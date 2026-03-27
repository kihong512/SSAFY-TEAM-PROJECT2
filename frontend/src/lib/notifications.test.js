import { describe, expect, it } from 'vitest';
import { resolveNotificationTarget } from './notifications';

describe('resolveNotificationTarget', () => {
    it.each([
        [
            '현재 라우터 경로는 그대로 유지한다',
            { type: 'REMITTANCE', targetUrl: '/profile/transfer' },
            '/profile/transfer',
        ],
        [
            '회비 관련 구형 경로를 정산 화면으로 변환한다',
            { type: 'DUES_REQUEST', targetUrl: '/meeting/12/dues' },
            '/billing?groupId=12',
        ],
        [
            '구형 모임 정산 경로를 정산 화면으로 변환한다',
            { type: 'SETTLEMENT', targetUrl: '/moim/7/settlement' },
            '/billing?groupId=7',
        ],
        [
            '사진 요청 구형 결제 경로는 타임라인으로 변환한다',
            { type: 'PHOTO_REQUEST', targetUrl: '/meeting/5/payment/TX-1' },
            '/timeline?groupId=5',
        ],
        [
            '모임 결제 구형 경로는 소비내역으로 변환한다',
            { type: 'MOIM_PAID', targetUrl: '/meeting/5/payment' },
            '/groups/5/expenses',
        ],
        [
            '상점 결제 구형 경로는 소비내역으로 변환한다',
            { type: 'MERCHANT_PAYMENT', targetUrl: '/meeting/9/payment/TX-9' },
            '/groups/9/expenses',
        ],
        [
            '구형 송금 경로를 현재 송금 화면으로 변환한다',
            { type: 'REMITTANCE', targetUrl: '/account/transfer' },
            '/profile/transfer',
        ],
        [
            '구형 자동이체 경로를 현재 자동이체 화면으로 변환한다',
            { type: 'AUTO_TRANSFER_SUCCESS', targetUrl: '/mypage/auto-transfer' },
            '/profile/auto-transfer',
        ],
        [
            '구형 카드 발급 경로를 프로필 화면으로 변환한다',
            { type: 'CARD_ISSUED', targetUrl: '/mypage/cards' },
            '/profile',
        ],
        [
            '모임 초대 경로를 모임 상세 화면으로 변환한다',
            { type: 'MEETING_INVITE', targetUrl: '/meeting/8' },
            '/groups/8',
        ],
        [
            '새 멤버 경로를 모임 상세 화면으로 변환한다',
            { type: 'NEW_MEMBER', targetUrl: '/moim/4/members' },
            '/groups/4',
        ],
        [
            '송금 알림은 경로가 없어도 송금 화면으로 이동한다',
            { type: 'REMITTANCE', targetUrl: null },
            '/profile/transfer',
        ],
        [
            '자동이체 실패 알림은 경로가 없어도 자동이체 화면으로 이동한다',
            { type: 'AUTO_TRANSFER_FAIL', targetUrl: '' },
            '/profile/auto-transfer',
        ],
        [
            '카드 발급 알림은 경로가 없어도 프로필로 이동한다',
            { type: 'CARD_ISSUED', targetUrl: null },
            '/profile',
        ],
        [
            '사진 요청 알림은 경로가 없어도 타임라인으로 이동한다',
            { type: 'PHOTO_REQUEST', targetUrl: undefined },
            '/timeline',
        ],
        [
            '모임 결제 알림은 경로가 없어도 소비내역으로 이동한다',
            { type: 'MOIM_PAID', targetUrl: undefined },
            '/groups/none/expenses',
        ],
        [
            '상점 결제 알림은 경로가 없어도 소비내역으로 이동한다',
            { type: 'MERCHANT_PAYMENT', targetUrl: undefined },
            '/groups/none/expenses',
        ],
        [
            '해석할 수 없는 알림은 알림 히스토리로 이동한다',
            { type: 'UNKNOWN', targetUrl: null },
            '/profile/push-history',
        ],
    ])('%s', (_, notification, expectedPath) => {
        expect(resolveNotificationTarget(notification)).toBe(expectedPath);
    });
});
