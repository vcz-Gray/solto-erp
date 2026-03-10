/**
 * 이메일 자동 분류 엔진 — 규칙 기반 + LLM 기반 분류
 * SPEC-12 Task 4.2
 */

export type EmailCategory =
    | 'PO'
    | 'COLOR_COMMENT'
    | 'DELIVERY_REQUEST'
    | 'CALLOUT'
    | 'PI'
    | 'GENERAL'
    | 'OTHER';

export type AutoAction =
    | 'PARSE_PO'
    | 'UPDATE_DEV_CHART'
    | 'NOTIFY_ORDER_TEAM'
    | 'NOTIFY_SHIPPING'
    | 'NONE';

export interface EmailClassificationRule {
    id?: string;
    rule_name: string;
    sender_pattern: string;
    subject_pattern: string;
    body_keywords?: string[];
    category: EmailCategory;
    auto_action: AutoAction;
    priority: number;
    enabled: boolean;
}

export interface ClassificationResult {
    category: EmailCategory;
    confidence: number;
    matched_rule?: string;
    auto_action: AutoAction;
    reasoning?: string;
}

/** 기본 분류 규칙 */
export const DEFAULT_RULES: EmailClassificationRule[] = [
    {
        rule_name: 'Coach PO',
        sender_pattern: '@coach.com',
        subject_pattern: '(PO|Purchase Order|RMPO)',
        category: 'PO',
        auto_action: 'PARSE_PO',
        priority: 1,
        enabled: true,
    },
    {
        rule_name: 'MK PO',
        sender_pattern: '@michaelkors.com',
        subject_pattern: '(PO|Purchase Order|Order)',
        category: 'PO',
        auto_action: 'PARSE_PO',
        priority: 2,
        enabled: true,
    },
    {
        rule_name: 'Color Comment',
        sender_pattern: '',
        subject_pattern: '(color|colour|칼라|컬러|comment|코멘트)',
        category: 'COLOR_COMMENT',
        auto_action: 'UPDATE_DEV_CHART',
        priority: 3,
        enabled: true,
    },
    {
        rule_name: 'Delivery Request',
        sender_pattern: '',
        subject_pattern: '(delivery|납기|ETD|ship date|선적)',
        category: 'DELIVERY_REQUEST',
        auto_action: 'NOTIFY_ORDER_TEAM',
        priority: 4,
        enabled: true,
    },
    {
        rule_name: 'Callout',
        sender_pattern: '',
        subject_pattern: '(callout|call-out|콜아웃)',
        category: 'CALLOUT',
        auto_action: 'NOTIFY_ORDER_TEAM',
        priority: 5,
        enabled: true,
    },
];

/** 규칙 기반 분류 */
export function classifyByRules(
    email: { from: string; subject: string; body?: string },
    rules: EmailClassificationRule[],
): ClassificationResult | null {
    const enabledRules = rules.filter((r) => r.enabled).sort((a, b) => a.priority - b.priority);

    for (const rule of enabledRules) {
        let senderMatch = true;
        let subjectMatch = true;
        let bodyMatch = true;

        if (rule.sender_pattern) {
            const pattern = new RegExp(rule.sender_pattern, 'i');
            senderMatch = pattern.test(email.from);
        }

        if (rule.subject_pattern) {
            const pattern = new RegExp(rule.subject_pattern, 'i');
            subjectMatch = pattern.test(email.subject);
        }

        if (rule.body_keywords && rule.body_keywords.length > 0 && email.body) {
            const bodyLower = email.body.toLowerCase();
            bodyMatch = rule.body_keywords.some((kw) => bodyLower.includes(kw.toLowerCase()));
        }

        if (senderMatch && subjectMatch && bodyMatch) {
            return {
                category: rule.category,
                confidence: 0.85,
                matched_rule: rule.rule_name,
                auto_action: rule.auto_action,
                reasoning: `규칙 "${rule.rule_name}" 매칭`,
            };
        }
    }

    return null;
}

/** LLM 분류용 프롬프트 생성 */
export function buildClassificationPrompt(email: {
    from: string;
    subject: string;
    body: string;
}): string {
    return `다음 이메일을 분류해주세요.

발신자: ${email.from}
제목: ${email.subject}
본문 (처음 500자):
${email.body.slice(0, 500)}

카테고리 중 하나를 선택하세요:
- PO: 구매 주문서 (Purchase Order)
- COLOR_COMMENT: 칼라 코멘트 / 색상 관련
- DELIVERY_REQUEST: 납기 요청 / 선적일 관련
- CALLOUT: 콜아웃 / 추가 주문
- PI: 프로포마 인보이스 관련
- GENERAL: 일반 업무 이메일
- OTHER: 기타

JSON 형식으로 응답:
{"category": "카테고리", "confidence": 0.0~1.0, "reasoning": "분류 근거"}`;
}

/** 분류 결과 파싱 */
export function parseClassificationResponse(response: string): ClassificationResult | null {
    try {
        const jsonMatch = response.match(/\{[\s\S]*?\}/);
        if (!jsonMatch) return null;
        const parsed = JSON.parse(jsonMatch[0]);
        const validCategories: EmailCategory[] = [
            'PO',
            'COLOR_COMMENT',
            'DELIVERY_REQUEST',
            'CALLOUT',
            'PI',
            'GENERAL',
            'OTHER',
        ];
        if (!validCategories.includes(parsed.category)) return null;

        const actionMap: Record<EmailCategory, AutoAction> = {
            PO: 'PARSE_PO',
            COLOR_COMMENT: 'UPDATE_DEV_CHART',
            DELIVERY_REQUEST: 'NOTIFY_ORDER_TEAM',
            CALLOUT: 'NOTIFY_ORDER_TEAM',
            PI: 'NONE',
            GENERAL: 'NONE',
            OTHER: 'NONE',
        };

        return {
            category: parsed.category,
            confidence: Math.min(1, Math.max(0, Number(parsed.confidence) || 0.5)),
            auto_action: actionMap[parsed.category as EmailCategory] || 'NONE',
            reasoning: parsed.reasoning || '',
        };
    } catch {
        return null;
    }
}
