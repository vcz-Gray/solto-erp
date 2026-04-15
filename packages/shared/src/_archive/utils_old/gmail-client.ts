/**
 * Gmail API 클라이언트 유틸리티
 * SPEC-12 Task 3.3
 */

export interface GmailConfig {
    client_id: string;
    client_secret: string;
    refresh_token: string;
}

export interface GmailMessage {
    id: string;
    threadId: string;
    subject: string;
    from: string;
    to: string;
    date: string;
    snippet: string;
    body_text?: string;
    body_html?: string;
    attachments: GmailAttachment[];
    labels: string[];
}

export interface GmailAttachment {
    id: string;
    filename: string;
    mimeType: string;
    size: number;
}

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1/users/me';

/** OAuth2 액세스 토큰 갱신 */
export async function refreshAccessToken(config: GmailConfig): Promise<string> {
    const resp = await fetch(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            client_id: config.client_id,
            client_secret: config.client_secret,
            refresh_token: config.refresh_token,
            grant_type: 'refresh_token',
        }),
    });
    const data = await resp.json();
    if (!data.access_token) throw new Error('Failed to refresh token');
    return data.access_token;
}

/** 메일 목록 조회 */
export async function listMessages(
    accessToken: string,
    query?: string,
    maxResults = 20,
): Promise<Array<{ id: string; threadId: string }>> {
    const params = new URLSearchParams({ maxResults: String(maxResults) });
    if (query) params.set('q', query);

    const resp = await fetch(`${GMAIL_API_BASE}/messages?${params}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await resp.json();
    return data.messages || [];
}

/** 메일 상세 조회 */
export async function getMessage(accessToken: string, messageId: string): Promise<GmailMessage> {
    const resp = await fetch(`${GMAIL_API_BASE}/messages/${messageId}?format=full`, {
        headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await resp.json();

    const headers = data.payload?.headers || [];
    const getHeader = (name: string) =>
        headers.find(
            (h: { name: string; value: string }) => h.name.toLowerCase() === name.toLowerCase(),
        )?.value || '';

    const attachments: GmailAttachment[] = [];
    const parts = data.payload?.parts || [];

    function extractParts(partList: any[]) {
        for (const part of partList) {
            if (part.filename && part.body?.attachmentId) {
                attachments.push({
                    id: part.body.attachmentId,
                    filename: part.filename,
                    mimeType: part.mimeType,
                    size: part.body.size || 0,
                });
            }
            if (part.parts) extractParts(part.parts);
        }
    }
    extractParts(parts);

    return {
        id: data.id,
        threadId: data.threadId,
        subject: getHeader('Subject'),
        from: getHeader('From'),
        to: getHeader('To'),
        date: getHeader('Date'),
        snippet: data.snippet || '',
        attachments,
        labels: data.labelIds || [],
    };
}

/** 첨부파일 다운로드 */
export async function getAttachment(
    accessToken: string,
    messageId: string,
    attachmentId: string,
): Promise<Uint8Array> {
    const resp = await fetch(
        `${GMAIL_API_BASE}/messages/${messageId}/attachments/${attachmentId}`,
        { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    const data = await resp.json();
    const base64 = (data.data || '').replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
}

/** 메일 발송 */
export async function sendMessage(
    accessToken: string,
    to: string,
    subject: string,
    htmlBody: string,
    attachments?: Array<{ filename: string; mimeType: string; data: Uint8Array }>,
): Promise<{ id: string }> {
    const boundary = 'boundary_' + Date.now();
    let mimeMessage = [
        `To: ${to}`,
        `Subject: =?UTF-8?B?${btoa(unescape(encodeURIComponent(subject)))}?=`,
        'MIME-Version: 1.0',
        `Content-Type: multipart/mixed; boundary="${boundary}"`,
        '',
        `--${boundary}`,
        'Content-Type: text/html; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
        '',
        btoa(unescape(encodeURIComponent(htmlBody))),
    ].join('\r\n');

    if (attachments) {
        for (const att of attachments) {
            const b64 = btoa(String.fromCharCode(...att.data));
            mimeMessage += [
                '',
                `--${boundary}`,
                `Content-Type: ${att.mimeType}; name="${att.filename}"`,
                'Content-Transfer-Encoding: base64',
                `Content-Disposition: attachment; filename="${att.filename}"`,
                '',
                b64,
            ].join('\r\n');
        }
    }

    mimeMessage += `\r\n--${boundary}--`;

    const encoded = btoa(unescape(encodeURIComponent(mimeMessage)))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

    const resp = await fetch(`${GMAIL_API_BASE}/messages/send`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ raw: encoded }),
    });

    return resp.json();
}

// --- Gmail API 확장 (요구사항 13, 22) ---

export interface GmailLabel {
    id: string;
    name: string;
    type: 'system' | 'user';
}

/** Gmail 라벨 적용/제거 */
export async function applyLabel(
    accessToken: string,
    messageId: string,
    addLabelIds: string[],
    removeLabelIds?: string[],
): Promise<void> {
    const resp = await fetch(`${GMAIL_API_BASE}/messages/${messageId}/modify`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            addLabelIds,
            removeLabelIds: removeLabelIds || [],
        }),
    });
    if (!resp.ok) {
        throw new Error(`Gmail applyLabel failed: ${resp.status}`);
    }
}

/** Gmail 라벨 목록 조회 */
export async function listLabels(accessToken: string): Promise<GmailLabel[]> {
    const resp = await fetch(`${GMAIL_API_BASE}/labels`, {
        headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!resp.ok) {
        throw new Error(`Gmail listLabels failed: ${resp.status}`);
    }
    const data = await resp.json();
    return (data.labels || []).map((l: { id: string; name: string; type: string }) => ({
        id: l.id,
        name: l.name,
        type: l.type === 'system' ? 'system' : 'user',
    }));
}
