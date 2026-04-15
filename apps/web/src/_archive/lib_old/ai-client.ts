/**
 * AI 연동 클라이언트 — Server Action 내에서만 호출
 * OpenAI GPT-4o 기반 코멘트 분류, 한국어 요약, 오타 검출
 */

import type {
    ClassificationResult,
    KoreanSummaryResult,
    TypoCheckResult,
    TypoItem,
    LabelFieldMap,
    MasterDataMap,
} from '@solto/shared';

const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
const MODEL = 'gpt-4o';
const TIMEOUT_MS = 30_000;
const MAX_RETRIES = 2;
const RETRY_DELAYS = [1000, 3000];

async function callOpenAI(systemPrompt: string, userMessage: string): Promise<string> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('OPENAI_API_KEY not configured');

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

            const resp = await fetch(OPENAI_API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                    model: MODEL,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: userMessage },
                    ],
                    temperature: 0.3,
                    response_format: { type: 'json_object' },
                }),
                signal: controller.signal,
            });

            clearTimeout(timer);

            if (!resp.ok) {
                throw new Error(`OpenAI API error: ${resp.status} ${resp.statusText}`);
            }

            const data = await resp.json();
            return data.choices?.[0]?.message?.content || '';
        } catch (err) {
            lastError = err instanceof Error ? err : new Error(String(err));
            if (attempt < MAX_RETRIES) {
                await new Promise((r) => setTimeout(r, RETRY_DELAYS[attempt]));
            }
        }
    }

    throw lastError || new Error('AI call failed');
}

/** 코멘트 자동 분류 (요구사항 3) */
export async function classifyComment(text: string): Promise<ClassificationResult> {
    if (!text || text.trim().length === 0) {
        return { classification: 'UNCLASSIFIABLE', confidence: 0, reason: 'Empty comment' };
    }

    const systemPrompt = `You are a fashion industry comment classifier for a synthetic leather trading company.
Classify the following buyer comment as one of: APPROVED, REJECTED, PENDING.
- APPROVED: buyer explicitly approves the color/material/sample
- REJECTED: buyer explicitly rejects or requests changes
- PENDING: buyer asks questions or provides partial feedback without clear decision
Return JSON: {"classification": "APPROVED"|"REJECTED"|"PENDING", "confidence": 0.0-1.0, "reason": "brief explanation"}`;

    try {
        const raw = await callOpenAI(systemPrompt, text);
        const parsed = JSON.parse(raw);
        const classification = ['APPROVED', 'REJECTED', 'PENDING'].includes(parsed.classification)
            ? parsed.classification
            : 'UNCLASSIFIABLE';
        return {
            classification,
            confidence: Math.min(1, Math.max(0, Number(parsed.confidence) || 0)),
            reason: parsed.reason || '',
        };
    } catch {
        return { classification: 'UNCLASSIFIABLE', confidence: 0, reason: 'Classification failed' };
    }
}

/** 영문→한국어 핵심 요약 (요구사항 4) */
export async function summarizeToKorean(englishText: string): Promise<KoreanSummaryResult> {
    if (!englishText || englishText.trim().length === 0) {
        return { summary: '', actionItems: [] };
    }

    const systemPrompt = `You are a translator for a Korean synthetic leather trading company.
Summarize the following English buyer comment in Korean (3 sentences max).
Extract key action items in Korean, each ending with "~해야 함".
Return JSON: {"summary": "한국어 요약", "actionItems": ["액션1 ~해야 함", "액션2 ~해야 함"]}`;

    try {
        const raw = await callOpenAI(systemPrompt, englishText);
        const parsed = JSON.parse(raw);
        return {
            summary: parsed.summary || '',
            actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems : [],
        };
    } catch {
        return { summary: '요약 생성 실패', actionItems: [] };
    }
}

/** Levenshtein distance 계산 */
function levenshtein(a: string, b: string): number {
    const la = a.length;
    const lb = b.length;
    const dp: number[][] = Array.from({ length: la + 1 }, () => Array(lb + 1).fill(0));
    for (let i = 0; i <= la; i++) dp[i]![0] = i;
    for (let j = 0; j <= lb; j++) dp[0]![j] = j;
    for (let i = 1; i <= la; i++) {
        for (let j = 1; j <= lb; j++) {
            dp[i]![j] = Math.min(
                dp[i - 1]![j]! + 1,
                dp[i]![j - 1]! + 1,
                dp[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
            );
        }
    }
    return dp[la]![lb]!;
}

/** 라벨 오타 검출 (요구사항 6) — 로컬 비교 우선 */
export async function detectTypos(
    labelFields: LabelFieldMap,
    masterData: MasterDataMap,
): Promise<TypoCheckResult> {
    const typos: TypoItem[] = [];

    // item_name 체크
    if (labelFields.item_name) {
        const match = findBestMatch(
            labelFields.item_name,
            masterData.products.map((p) => p.canonical_name),
        );
        if (match) typos.push({ ...match, field: 'item_name' });
    }

    // color_name 체크
    if (labelFields.color_name) {
        const match = findBestMatch(
            labelFields.color_name,
            masterData.colors.map((c) => c.canonical_name),
        );
        if (match) typos.push({ ...match, field: 'color_name' });
    }

    // from_company / to_company 체크
    for (const field of ['from_company', 'to_company'] as const) {
        const val = labelFields[field];
        if (val) {
            const match = findBestMatch(
                val,
                masterData.suppliers.map((s) => s.name),
            );
            if (match) typos.push({ ...match, field });
        }
    }

    const hasError = typos.some((t) => t.type === 'MISSING');
    const hasWarning = typos.some((t) => t.type === 'SPELLING' || t.type === 'CODE_MISMATCH');

    return {
        typos,
        status: hasError ? 'ERROR' : hasWarning ? 'WARNING' : 'CLEAN',
    };
}

function findBestMatch(input: string, candidates: string[]): Omit<TypoItem, 'field'> | null {
    const normalized = input.trim().toLowerCase();
    if (!normalized) return null;

    let bestDist = Infinity;
    let bestCandidate = '';

    for (const candidate of candidates) {
        const dist = levenshtein(normalized, candidate.toLowerCase());
        if (dist < bestDist) {
            bestDist = dist;
            bestCandidate = candidate;
        }
    }

    if (bestDist === 0) return null; // exact match
    if (bestDist <= 2) {
        return { original: input, suggested: bestCandidate, type: 'SPELLING' };
    }
    // No close match found
    return { original: input, suggested: '', type: 'MISSING' };
}
