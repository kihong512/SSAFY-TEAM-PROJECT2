import { describe, expect, it } from 'vitest';
import { resolveNotificationTarget } from './notifications';

describe('resolveNotificationTarget', () => {
    it.each([
        [
            '현재 송금 화면 경로는 거래내역으로 보정한다',
            { type: 'REMITTANCE', targetUrl: '/profile/transfer' },
            '/profile/history',
        ],
        [
            '상점 결제 알림이 현재 타임라인 경로를 들고 있어도 소비내역으로 이동한다',
            { type: 'MERCHANT_PAYMENT', targetUrl: '/timeline?groupId=5' },
            '/groups/5/expenses',
        ],
        [
            '송금 알림이 현재 타임라인 경로를 들고 있어도 소비내역으로 이동한다',
            { type: 'REMITTANCE', targetUrl: '/timeline?groupId=8' },
            '/groups/8/expenses',
        ],
        [
            '회비 관련 구형 경로를 정산 화면으로 변환한다',
            { type: 'DUES_REQUEST', targetUrl: '/meeting/12/dues' },
            '/billing?groupId=12',
        ],
        [
            '정산 구형 경로를 정산 화면으로 변환한다',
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
            '구형 송금 경로는 거래내역으로 변환한다',
            { type: 'REMITTANCE', targetUrl: '/account/transfer' },
            '/profile/history',
        ],
        [
            '구형 자동이체 경로는 현재 자동이체 화면으로 변환한다',
            { type: 'AUTO_TRANSFER_SUCCESS', targetUrl: '/mypage/auto-transfer' },
            '/profile/auto-transfer',
        ],
        [
            '구형 카드 발급 경로는 프로필로 변환한다',
            { type: 'CARD_ISSUED', targetUrl: '/mypage/cards' },
            '/profile',
        ],
        [
            '모임 초대 경로는 모임 상세 화면으로 변환한다',
            { type: 'MEETING_INVITE', targetUrl: '/meeting/8' },
            '/groups/8',
        ],
        [
            '새 멤버 경로는 모임 상세 화면으로 변환한다',
            { type: 'NEW_MEMBER', targetUrl: '/moim/4/members' },
            '/groups/4',
        ],
        [
            '송금 알림은 경로가 없어도 거래내역 화면으로 이동한다',
            { type: 'REMITTANCE', targetUrl: null },
            '/profile/history',
        ],
        [
            '이체 알림은 경로가 없어도 거래내역 화면으로 이동한다',
            { type: 'TRANSFER', targetUrl: undefined },
            '/profile/history',
        ],
        [
            '자동이체 실패 알림은 자동이체 화면으로 이동한다',
            { type: 'AUTO_TRANSFER_FAIL', targetUrl: '' },
            '/profile/auto-transfer',
        ],
        [
            '카드 발급 알림은 프로필로 이동한다',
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
            '알 수 없는 알림은 알림 이력으로 이동한다',
            { type: 'UNKNOWN', targetUrl: null },
            '/profile/push-history',
        ],
    ])('%s', (_, notification, expectedPath) => {
        expect(resolveNotificationTarget(notification)).toBe(expectedPath);
    });
});
