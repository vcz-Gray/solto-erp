export const APPROVAL_TARGET_TYPES = [
    'STPO',
    'BS',
    'BOOKING',
    'COMMERCIAL_INVOICE',
    'DEBIT_NOTE',
    'SAMPLE_ORDER',
    'COLOR_STD_DISPATCH',
    'ML_RECOLOR',
    'PRICE_CHANGE',
    'NC_COMPENSATION',
    'FDS_PRICE_LOCK',
    'USER_REGISTRATION',
] as const

export type ApprovalTargetType = (typeof APPROVAL_TARGET_TYPES)[number]

export const APPROVAL_STEP_TYPES = ['APPROVE', 'CONSULT', 'REFERENCE'] as const
export type ApprovalStepType = (typeof APPROVAL_STEP_TYPES)[number]

export function detailLinkFor(targetType: string, targetId: string): string {
    switch (targetType) {
        case 'STPO':
            return `/production/stpo/${targetId}`
        case 'COMMERCIAL_INVOICE':
            return `/shipment/invoice/${targetId}`
        case 'BOOKING':
            return `/shipment/${targetId}`
        case 'BS':
            return `/finance/bs/${targetId}`
        case 'DEBIT_NOTE':
            return `/finance/debit-notes/${targetId}`
        case 'SAMPLE_ORDER':
            return `/development/samples/${targetId}`
        case 'COLOR_STD_DISPATCH':
            return `/development/std-list?std_id=${targetId}`
        case 'ML_RECOLOR':
            return `/inventory/ml?id=${targetId}`
        case 'PRICE_CHANGE':
            return `/master/prices?id=${targetId}`
        case 'NC_COMPENSATION':
            return `/quality/nc/${targetId}`
        case 'FDS_PRICE_LOCK':
            return `/development/fds?id=${targetId}`
        case 'USER_REGISTRATION':
            return `/admin/users?id=${targetId}`
        default:
            return '/approvals'
    }
}
