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
    TRANSFER: { label: '이체', color: '#0f766e' },
    NEW_MEMBER: { label: '새 멤버', color: '#9333ea' },
    CARD_ISSUED: { label: '카드 발급', color: '#e11d48' },
};

export function getNotificationMeta(type) {
    return NOTIFICATION_META[type] ?? {
        label: '알림',
        color: '#6b7280',
    };
}
