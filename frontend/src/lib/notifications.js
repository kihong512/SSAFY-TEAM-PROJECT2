export const NOTIFICATION_META = {
    MEETING_INVITE: { label: '모임 초대', color: '#2563eb' },
    DUES_REQUEST: { label: '회비 요청', color: '#f59e0b' },
    DUES_PAID: { label: '회비 납부', color: '#16a34a' },
    OVERDUE: { label: '연체 알림', color: '#dc2626' },
    SETTLEMENT: { label: '정산 알림', color: '#7c3aed' },
    PHOTO_REQUEST: { label: '사진 요청', color: '#db2777' },
    AUTO_TRANSFER_SUCCESS: { label: '자동이체 성공', color: '#059669' },
    AUTO_TRANSFER_FAIL: { label: '자동이체 실패', color: '#dc2626' },
    DOCK_CHOCK: { label: '입출금 알림', color: '#ea580c' },
    MOIM_PAID: { label: '모임 결제', color: '#0891b2' },
    REMITTANCE: { label: '송금', color: '#0f766e' },
    TRANSFER: { label: '이체', color: '#0f766e' },
    NEW_MEMBER: { label: '새 멤버', color: '#9333ea' },
    CARD_ISSUED: { label: '카드 발급', color: '#e11d48' },
    MERCHANT_PAYMENT: { label: '\uACB0\uC81C', color: '#0891b2' },
};

const CURRENT_ROUTE_PATTERNS = [
    /^\/groups$/,
    /^\/groups\/[^/?#]+$/,
    /^\/groups\/[^/?#]+\/edit$/,
    /^\/groups\/[^/?#]+\/expenses$/,
    /^\/groups\/[^/?#]+\/split$/,
    /^\/profile$/,
    /^\/profile\/security$/,
    /^\/profile\/transfer$/,
    /^\/profile\/auto-transfer$/,
    /^\/profile\/auto-transfer\/setup$/,
    /^\/profile\/history$/,
    /^\/profile\/push-history$/,
    /^\/timeline$/,
    /^\/timeline\/map$/,
    /^\/billing$/,
    /^\/create$/,
    /^\/split$/,
    /^\/join\/[^/?#]+$/,
    /^\/mfa\/(?:verify|intro|setup)$/,
    /^\/login$/,
    /^\/onboarding$/,
    /^\/auth\/callback$/,
];

const BILLING_NOTIFICATION_TYPES = new Set([
    'DUES_REQUEST',
    'DUES_PAID',
    'OVERDUE',
    'SETTLEMENT',
    'DOCK_CHOCK',
]);

const EXPENSE_NOTIFICATION_TYPES = new Set([
    'MOIM_PAID',
    'MERCHANT_PAYMENT',
]);

const TIMELINE_NOTIFICATION_TYPES = new Set([
    'PHOTO_REQUEST',
]);

function parseTargetUrl(targetUrl) {
    if (typeof targetUrl !== 'string') {
        return null;
    }

    const trimmedUrl = targetUrl.trim();
    if (!trimmedUrl) {
        return null;
    }

    try {
        return new URL(trimmedUrl, 'https://notification.local');
    } catch {
        return null;
    }
}

function toInternalPath(parsedUrl) {
    return `${parsedUrl.pathname}${parsedUrl.search}${parsedUrl.hash}`;
}

function isCurrentAppRoute(pathname) {
    return CURRENT_ROUTE_PATTERNS.some((pattern) => pattern.test(pathname));
}

function extractMeetingId(pathname) {
    const match = pathname.match(/^\/(?:meeting|moim)\/(\d+)(?:\/|$)/);
    return match?.[1] ?? null;
}

function buildQueryPath(basePath, meetingId) {
    return meetingId ? `${basePath}?groupId=${meetingId}` : basePath;
}

function resolveExpensePathByMeetingId(meetingId) {
    return meetingId ? `/groups/${meetingId}/expenses` : '/groups/none/expenses';
}

function resolveCurrentAppNotificationTarget(notification, parsedUrl) {
    if (!parsedUrl || !isCurrentAppRoute(parsedUrl.pathname)) {
        return null;
    }

    const { pathname, searchParams } = parsedUrl;
    const meetingId = searchParams.get('groupId');

    if ((notification?.type === 'MOIM_PAID'
        || notification?.type === 'MERCHANT_PAYMENT'
        || notification?.type === 'REMITTANCE'
        || notification?.type === 'TRANSFER')
        && pathname === '/timeline'
    ) {
        return resolveExpensePathByMeetingId(meetingId);
    }

    if (notification?.type === 'REMITTANCE' || notification?.type === 'TRANSFER') {
        if (pathname === '/profile/transfer') {
            return '/profile/history';
        }

        if (pathname === '/timeline') {
            return resolveExpensePathByMeetingId(meetingId);
        }
    }

    return toInternalPath(parsedUrl);
}

function resolveLegacyNotificationTarget(notification) {
    const parsedUrl = parseTargetUrl(notification?.targetUrl);
    if (!parsedUrl) {
        return null;
    }

    const { pathname } = parsedUrl;
    const meetingId = extractMeetingId(pathname);

    if (/^\/(?:meeting|moim)\/\d+\/(?:dues|settlement)(?:\/.*)?$/.test(pathname)) {
        return buildQueryPath('/billing', meetingId);
    }

    if (/^\/(?:meeting|moim)\/\d+\/payment(?:\/.*)?$/.test(pathname)) {
        if (notification?.type === 'PHOTO_REQUEST') {
            return buildQueryPath('/timeline', meetingId);
        }

        if (
            notification?.type === 'MOIM_PAID'
            || notification?.type === 'MERCHANT_PAYMENT'
            || notification?.type === 'REMITTANCE'
            || notification?.type === 'TRANSFER'
        ) {
            return resolveExpensePathByMeetingId(meetingId);
        }

        return buildQueryPath('/timeline', meetingId);
    }

    if (/^\/(?:meeting|moim)\/\d+\/members(?:\/.*)?$/.test(pathname)) {
        return meetingId ? `/groups/${meetingId}` : '/groups';
    }

    if (/^\/(?:meeting|moim)\/\d+(?:\/.*)?$/.test(pathname)) {
        return meetingId ? `/groups/${meetingId}` : '/groups';
    }

    if (pathname === '/account/transfer') {
        return notification?.type === 'REMITTANCE' || notification?.type === 'TRANSFER'
            ? '/profile/history'
            : '/profile/transfer';
    }

    if (pathname.startsWith('/mypage/auto-transfer')) {
        return '/profile/auto-transfer';
    }

    if (pathname === '/mypage/cards') {
        return '/profile';
    }

    return null;
}

function resolveNotificationFallback(type) {
    if (BILLING_NOTIFICATION_TYPES.has(type)) {
        return '/billing';
    }

    if (EXPENSE_NOTIFICATION_TYPES.has(type)) {
        return '/groups/none/expenses';
    }

    if (TIMELINE_NOTIFICATION_TYPES.has(type)) {
        return '/timeline';
    }

    if (type === 'REMITTANCE' || type === 'TRANSFER') {
        return '/profile/history';
    }

    if (type === 'AUTO_TRANSFER_SUCCESS' || type === 'AUTO_TRANSFER_FAIL') {
        return '/profile/auto-transfer';
    }

    if (type === 'CARD_ISSUED') {
        return '/profile';
    }

    if (type === 'MEETING_INVITE' || type === 'NEW_MEMBER') {
        return '/groups';
    }

    return '/profile/push-history';
}

export function getNotificationMeta(type) {
    return NOTIFICATION_META[type] ?? {
        label: '알림',
        color: '#6b7280',
    };
}

export function resolveNotificationTarget(notification) {
    const parsedUrl = parseTargetUrl(notification?.targetUrl);

    if (parsedUrl && isCurrentAppRoute(parsedUrl.pathname)) {
        return resolveCurrentAppNotificationTarget(notification, parsedUrl);
    }

    return resolveLegacyNotificationTarget(notification)
        ?? resolveNotificationFallback(notification?.type);
}
