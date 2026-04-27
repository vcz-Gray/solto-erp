/**
 * 트랜잭션 이메일 전송 유틸 (서버 전용)
 *
 * 현재 구현:
 *   - dev: console.log (코드 확인용)
 *   - prod: SMTP/Resend/SendGrid 등 환경변수로 와이어업 (TODO)
 *
 * 나중에 SMTP 설정 시 sendMfaOtpEmail 한 곳만 교체하면 됨.
 *
 * 환경변수 (Phase 2):
 *   EMAIL_PROVIDER     = "resend" | "smtp" | "console" (default in dev: console)
 *   RESEND_API_KEY     = re_...
 *   EMAIL_FROM         = "Solto ERP <noreply@solto.biz>"
 *   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_SECURE
 */

const PROVIDER = process.env.EMAIL_PROVIDER ?? 'console'
const FROM = process.env.EMAIL_FROM ?? 'Solto ERP <noreply@solto.biz>'

interface SendEmailParams {
  to: string
  subject: string
  text: string
  html?: string
}

async function sendViaConsole({ to, subject, text }: SendEmailParams) {
  // eslint-disable-next-line no-console
  console.log(
    `\n────────── EMAIL (console mode) ──────────\nTo:      ${to}\nFrom:    ${FROM}\nSubject: ${subject}\n──────────────────────────────────────────\n${text}\n──────────────────────────────────────────\n`,
  )
}

async function sendViaResend(params: SendEmailParams) {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    console.warn('[email] RESEND_API_KEY missing; falling back to console')
    return sendViaConsole(params)
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: FROM,
      to: params.to,
      subject: params.subject,
      text: params.text,
      ...(params.html ? { html: params.html } : {}),
    }),
  })
  if (!res.ok) {
    const txt = await res.text()
    console.error('[email] Resend failed:', res.status, txt)
    throw new Error(`Resend failed: ${res.status}`)
  }
}

async function sendEmail(params: SendEmailParams): Promise<void> {
  switch (PROVIDER) {
    case 'resend':
      return sendViaResend(params)
    case 'console':
    default:
      return sendViaConsole(params)
  }
}

interface MfaOtpEmailParams {
  to: string
  code: string
  purpose: 'enroll' | 'verify'
  ttlMinutes: number
}

export async function sendMfaOtpEmail({ to, code, purpose, ttlMinutes }: MfaOtpEmailParams) {
  const subject =
    purpose === 'enroll'
      ? '[Solto ERP] Email MFA 등록 코드'
      : '[Solto ERP] 로그인 인증 코드'

  const text = [
    'Solto ERP 인증 코드',
    '',
    `${code}`,
    '',
    `이 코드는 ${ttlMinutes}분 동안 유효합니다.`,
    '본인이 요청하지 않았다면 비밀번호를 즉시 변경하고 관리자에게 알려주세요.',
    '',
    '---',
    'Solto ERP Verification Code',
    '',
    `${code}`,
    '',
    `Valid for ${ttlMinutes} minutes.`,
    'If you did not request this, change your password and contact your administrator.',
  ].join('\n')

  const html = `
    <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:24px">
      <h2 style="margin:0 0 16px">Solto ERP</h2>
      <p style="color:#475569;margin:0 0 24px">${
        purpose === 'enroll' ? 'MFA 등록을 완료하려면 아래 코드를 입력하세요.' : '로그인을 완료하려면 아래 코드를 입력하세요.'
      }</p>
      <div style="background:#f1f5f9;border-radius:8px;padding:24px;text-align:center;font-family:monospace;font-size:32px;letter-spacing:8px;font-weight:600;color:#0f172a">${code}</div>
      <p style="color:#64748b;font-size:13px;margin:16px 0 0">${ttlMinutes}분 안에 입력하지 않으면 만료됩니다.</p>
      <p style="color:#94a3b8;font-size:12px;margin:24px 0 0">본인이 요청하지 않았다면 무시하시고 관리자에게 알려주세요.</p>
    </div>
  `.trim()

  await sendEmail({ to, subject, text, html })
}
