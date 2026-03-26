const MOCK_GROUPS = [
    { id: 1, name: '그룹1' },
    { id: 2, name: '그룹2' },
    { id: 3, name: '그룹3' },
];

const API_PATHS = {
    overview: (groupId, month) => `/api/groups/${groupId}/billing/overview?month=${month}`,
    charges: (groupId, month, type) => `/api/groups/${groupId}/billing/charges?month=${month}&type=${type || 'all'}`,
    chargeDetail: (groupId, chargeId) => `/api/groups/${groupId}/billing/charges/${chargeId}`,
    updateTransaction: (groupId, chargeId, transactionId) =>
        `/api/groups/${groupId}/billing/charges/${chargeId}/transactions/${transactionId}`,
    reminder: (groupId, chargeId, memberId) =>
        `/api/groups/${groupId}/billing/charges/${chargeId}/reminders/${memberId}`,
};

const toMonthKey = (year, month) => `${year}-${String(month).padStart(2, '0')}`;

const clone = (value) => JSON.parse(JSON.stringify(value));

const makeTransaction = ({
    chargeId,
    id,
    date,
    time,
    memberId,
    memberName,
    amount,
    status,
    memo,
}) => ({
    id,
    chargeId,
    date,
    time,
    memberId,
    memberName,
    amount,
    status,
    memo,
});

const makeMemberStatus = ({ memberId, memberName, amountDue, amountPaid = 0, avatar = '' }) => ({
    memberId,
    memberName,
    amountDue,
    amountPaid,
    outstandingAmount: Number(amountDue || 0) - Number(amountPaid || 0),
    status: Number(amountPaid || 0) >= Number(amountDue || 0) ? 'paid' : 'unpaid',
    paidAt: '',
    avatar,
});

const initialBillingData = {
    1: {
        '2026-03': {
            charges: [
                {
                    id: 'g1-2026-03-reg-01',
                    groupId: 1,
                    type: 'regular',
                    title: '정기 회비',
                    description: '3월 정기 회비',
                    month: '2026-03',
                    dueDate: '2026-03-20',
                    createdAt: '2026-03-01T09:00:00',
                    status: 'open',
                    memberStatuses: [
                        makeMemberStatus({ memberId: 101, memberName: '김영수', amountDue: 45000, amountPaid: 45000 }),
                        makeMemberStatus({ memberId: 102, memberName: '이하늘', amountDue: 45000, amountPaid: 0 }),
                        makeMemberStatus({ memberId: 103, memberName: '박지현', amountDue: 45000, amountPaid: 45000 }),
                        makeMemberStatus({ memberId: 104, memberName: '최민수', amountDue: 45000, amountPaid: 0 }),
                        makeMemberStatus({ memberId: 105, memberName: '유가영', amountDue: 45000, amountPaid: 45000 }),
                        makeMemberStatus({ memberId: 106, memberName: '정우진', amountDue: 45000, amountPaid: 0 }),
                    ],
                    transactions: [
                        makeTransaction({
                            chargeId: 'g1-2026-03-reg-01',
                            id: 'g1-3-r-01',
                            date: '2026-03-02',
                            time: '09:12',
                            memberId: 101,
                            memberName: '김영수',
                            amount: 45000,
                            status: 'paid',
                            memo: '정기회비 입금',
                        }),
                        makeTransaction({
                            chargeId: 'g1-2026-03-reg-01',
                            id: 'g1-3-r-02',
                            date: '2026-03-04',
                            time: '11:22',
                            memberId: 102,
                            memberName: '이하늘',
                            amount: 45000,
                            status: 'unpaid',
                            memo: '미납',
                        }),
                        makeTransaction({
                            chargeId: 'g1-2026-03-reg-01',
                            id: 'g1-3-r-03',
                            date: '2026-03-05',
                            time: '08:20',
                            memberId: 103,
                            memberName: '박지현',
                            amount: 45000,
                            status: 'paid',
                            memo: '정기회비 입금',
                        }),
                        makeTransaction({
                            chargeId: 'g1-2026-03-reg-01',
                            id: 'g1-3-r-04',
                            date: '2026-03-07',
                            time: '19:10',
                            memberId: 104,
                            memberName: '최민수',
                            amount: 45000,
                            status: 'unpaid',
                            memo: '미납',
                        }),
                        makeTransaction({
                            chargeId: 'g1-2026-03-reg-01',
                            id: 'g1-3-r-05',
                            date: '2026-03-11',
                            time: '14:53',
                            memberId: 105,
                            memberName: '유가영',
                            amount: 45000,
                            status: 'paid',
                            memo: '정기회비 입금',
                        }),
                        makeTransaction({
                            chargeId: 'g1-2026-03-reg-01',
                            id: 'g1-3-r-06',
                            date: '2026-03-14',
                            time: '15:04',
                            memberId: 106,
                            memberName: '정우진',
                            amount: 45000,
                            status: 'unpaid',
                            memo: '미납',
                        }),
                    ],
                    totalDue: 270000,
                    totalPaid: 135000,
                    unpaidCount: 3,
                    paidCount: 3,
                    remainingAmount: 135000,
                    paidRatePercent: 50,
                },
                {
                    id: 'g1-2026-03-always-01',
                    groupId: 1,
                    type: 'always_on',
                    title: '상시 회비',
                    description: '공용 예비금',
                    month: '2026-03',
                    dueDate: '',
                    createdAt: '2026-01-01T11:00:00',
                    status: 'open',
                    memberStatuses: [
                        makeMemberStatus({ memberId: 201, memberName: '이하늘', amountDue: 12000, amountPaid: 12000 }),
                        makeMemberStatus({ memberId: 202, memberName: '김영수', amountDue: 12000, amountPaid: 0 }),
                        makeMemberStatus({ memberId: 203, memberName: '박지현', amountDue: 12000, amountPaid: 12000 }),
                    ],
                    transactions: [
                        makeTransaction({
                            chargeId: 'g1-2026-03-always-01',
                            id: 'g1-3-a-01',
                            date: '2026-03-01',
                            time: '10:00',
                            memberId: 201,
                            memberName: '이하늘',
                            amount: 12000,
                            status: 'paid',
                            memo: '상시 회비 납부',
                        }),
                        makeTransaction({
                            chargeId: 'g1-2026-03-always-01',
                            id: 'g1-3-a-02',
                            date: '2026-03-03',
                            time: '10:12',
                            memberId: 202,
                            memberName: '김영수',
                            amount: 12000,
                            status: 'unpaid',
                            memo: '미납',
                        }),
                        makeTransaction({
                            chargeId: 'g1-2026-03-always-01',
                            id: 'g1-3-a-03',
                            date: '2026-03-03',
                            time: '10:15',
                            memberId: 203,
                            memberName: '박지현',
                            amount: 12000,
                            status: 'paid',
                            memo: '상시 회비 납부',
                        }),
                    ],
                    totalDue: 36000,
                    totalPaid: 24000,
                    unpaidCount: 1,
                    paidCount: 2,
                    remainingAmount: 12000,
                    paidRatePercent: 67,
                },
                {
                    id: 'g1-2026-03-event-01',
                    groupId: 1,
                    type: 'event',
                    title: 'MT 회비',
                    description: '벚꽃 산행 MT 참가비',
                    month: '2026-03',
                    dueDate: '2026-03-25',
                    createdAt: '2026-03-05T15:11:00',
                    status: 'open',
                    memberStatuses: [
                        makeMemberStatus({ memberId: 301, memberName: '김영수', amountDue: 30000, amountPaid: 30000 }),
                        makeMemberStatus({ memberId: 302, memberName: '이하늘', amountDue: 30000, amountPaid: 0 }),
                        makeMemberStatus({ memberId: 303, memberName: '박지현', amountDue: 30000, amountPaid: 30000 }),
                        makeMemberStatus({ memberId: 304, memberName: '최민수', amountDue: 30000, amountPaid: 0 }),
                    ],
                    transactions: [
                        makeTransaction({
                            chargeId: 'g1-2026-03-event-01',
                            id: 'g1-3-e1-01',
                            date: '2026-03-07',
                            time: '09:30',
                            memberId: 301,
                            memberName: '김영수',
                            amount: 30000,
                            status: 'paid',
                            memo: 'MT 입금',
                        }),
                        makeTransaction({
                            chargeId: 'g1-2026-03-event-01',
                            id: 'g1-3-e1-02',
                            date: '2026-03-08',
                            time: '15:30',
                            memberId: 302,
                            memberName: '이하늘',
                            amount: 30000,
                            status: 'unpaid',
                            memo: '미납',
                        }),
                        makeTransaction({
                            chargeId: 'g1-2026-03-event-01',
                            id: 'g1-3-e1-03',
                            date: '2026-03-09',
                            time: '10:03',
                            memberId: 303,
                            memberName: '박지현',
                            amount: 30000,
                            status: 'paid',
                            memo: 'MT 입금',
                        }),
                        makeTransaction({
                            chargeId: 'g1-2026-03-event-01',
                            id: 'g1-3-e1-04',
                            date: '2026-03-09',
                            time: '11:01',
                            memberId: 304,
                            memberName: '최민수',
                            amount: 30000,
                            status: 'unpaid',
                            memo: '미납',
                        }),
                    ],
                    totalDue: 120000,
                    totalPaid: 60000,
                    unpaidCount: 2,
                    paidCount: 2,
                    remainingAmount: 60000,
                    paidRatePercent: 50,
                },
                {
                    id: 'g1-2026-03-event-02',
                    groupId: 1,
                    type: 'event',
                    title: '선물비',
                    description: '명절 선물비',
                    month: '2026-03',
                    dueDate: '',
                    createdAt: '2026-03-10T13:00:00',
                    status: 'open',
                    memberStatuses: [
                        makeMemberStatus({ memberId: 401, memberName: '유가영', amountDue: 20000, amountPaid: 20000 }),
                        makeMemberStatus({ memberId: 402, memberName: '정우진', amountDue: 20000, amountPaid: 0 }),
                        makeMemberStatus({ memberId: 403, memberName: '최민수', amountDue: 20000, amountPaid: 10000 }),
                    ],
                    transactions: [
                        makeTransaction({
                            chargeId: 'g1-2026-03-event-02',
                            id: 'g1-3-e2-01',
                            date: '2026-03-11',
                            time: '18:00',
                            memberId: 401,
                            memberName: '유가영',
                            amount: 20000,
                            status: 'paid',
                            memo: '선물비 납부',
                        }),
                        makeTransaction({
                            chargeId: 'g1-2026-03-event-02',
                            id: 'g1-3-e2-02',
                            date: '2026-03-11',
                            time: '18:10',
                            memberId: 402,
                            memberName: '정우진',
                            amount: 20000,
                            status: 'unpaid',
                            memo: '미납',
                        }),
                        makeTransaction({
                            chargeId: 'g1-2026-03-event-02',
                            id: 'g1-3-e2-03',
                            date: '2026-03-12',
                            time: '09:33',
                            memberId: 403,
                            memberName: '최민수',
                            amount: 20000,
                            status: 'unpaid',
                            memo: '부분 납부 후 미납',
                        }),
                    ],
                    totalDue: 60000,
                    totalPaid: 20000,
                    unpaidCount: 2,
                    paidCount: 1,
                    remainingAmount: 40000,
                    paidRatePercent: 33,
                },
            ],
        },
        '2026-04': {
            charges: [
                {
                    id: 'g1-2026-04-always-01',
                    groupId: 1,
                    type: 'always_on',
                    title: '상시 회비',
                    description: '공용 예비금',
                    month: '2026-04',
                    dueDate: '',
                    createdAt: '2026-01-01T11:00:00',
                    status: 'open',
                    memberStatuses: [
                        makeMemberStatus({ memberId: 201, memberName: '이하늘', amountDue: 12000, amountPaid: 12000 }),
                        makeMemberStatus({ memberId: 202, memberName: '김영수', amountDue: 12000, amountPaid: 12000 }),
                        makeMemberStatus({ memberId: 203, memberName: '박지현', amountDue: 12000, amountPaid: 12000 }),
                    ],
                    transactions: [
                        makeTransaction({
                            chargeId: 'g1-2026-04-always-01',
                            id: 'g1-4-a-01',
                            date: '2026-04-02',
                            time: '10:10',
                            memberId: 201,
                            memberName: '이하늘',
                            amount: 12000,
                            status: 'paid',
                            memo: '상시 회비 납부',
                        }),
                        makeTransaction({
                            chargeId: 'g1-2026-04-always-01',
                            id: 'g1-4-a-02',
                            date: '2026-04-02',
                            time: '10:12',
                            memberId: 202,
                            memberName: '김영수',
                            amount: 12000,
                            status: 'paid',
                            memo: '상시 회비 납부',
                        }),
                        makeTransaction({
                            chargeId: 'g1-2026-04-always-01',
                            id: 'g1-4-a-03',
                            date: '2026-04-02',
                            time: '11:20',
                            memberId: 203,
                            memberName: '박지현',
                            amount: 12000,
                            status: 'paid',
                            memo: '상시 회비 납부',
                        }),
                    ],
                    totalDue: 36000,
                    totalPaid: 36000,
                    unpaidCount: 0,
                    paidCount: 3,
                    remainingAmount: 0,
                    paidRatePercent: 100,
                },
                {
                    id: 'g1-2026-04-event-01',
                    groupId: 1,
                    type: 'event',
                    title: 'MT 회비',
                    description: '2차 MT 이벤트',
                    month: '2026-04',
                    dueDate: '2026-04-20',
                    createdAt: '2026-04-03T10:21:00',
                    status: 'open',
                    memberStatuses: [
                        makeMemberStatus({ memberId: 301, memberName: '김영수', amountDue: 25000, amountPaid: 0 }),
                        makeMemberStatus({ memberId: 302, memberName: '이하늘', amountDue: 25000, amountPaid: 0 }),
                        makeMemberStatus({ memberId: 303, memberName: '박지현', amountDue: 25000, amountPaid: 0 }),
                    ],
                    transactions: [
                        makeTransaction({
                            chargeId: 'g1-2026-04-event-01',
                            id: 'g1-4-e1-01',
                            date: '2026-04-10',
                            time: '10:30',
                            memberId: 301,
                            memberName: '김영수',
                            amount: 25000,
                            status: 'unpaid',
                            memo: '미납',
                        }),
                        makeTransaction({
                            chargeId: 'g1-2026-04-event-01',
                            id: 'g1-4-e1-02',
                            date: '2026-04-10',
                            time: '10:34',
                            memberId: 302,
                            memberName: '이하늘',
                            amount: 25000,
                            status: 'unpaid',
                            memo: '미납',
                        }),
                        makeTransaction({
                            chargeId: 'g1-2026-04-event-01',
                            id: 'g1-4-e1-03',
                            date: '2026-04-11',
                            time: '15:20',
                            memberId: 303,
                            memberName: '박지현',
                            amount: 25000,
                            status: 'unpaid',
                            memo: '미납',
                        }),
                    ],
                    totalDue: 75000,
                    totalPaid: 0,
                    unpaidCount: 3,
                    paidCount: 0,
                    remainingAmount: 75000,
                    paidRatePercent: 0,
                },
            ],
        },
    },
    2: {
        '2026-03': {
            charges: [
                {
                    id: 'g2-2026-03-reg-01',
                    groupId: 2,
                    type: 'regular',
                    title: '정기 회비',
                    description: '3월 정기 회비',
                    month: '2026-03',
                    dueDate: '2026-03-28',
                    createdAt: '2026-03-01T08:30:00',
                    status: 'open',
                    memberStatuses: [
                        makeMemberStatus({ memberId: 501, memberName: '한지우', amountDue: 40000, amountPaid: 40000 }),
                        makeMemberStatus({ memberId: 502, memberName: '강동원', amountDue: 40000, amountPaid: 40000 }),
                        makeMemberStatus({ memberId: 503, memberName: '김소연', amountDue: 40000, amountPaid: 0 }),
                    ],
                    transactions: [
                        makeTransaction({
                            chargeId: 'g2-2026-03-reg-01',
                            id: 'g2-3-r-01',
                            date: '2026-03-01',
                            time: '13:00',
                            memberId: 501,
                            memberName: '한지우',
                            amount: 40000,
                            status: 'paid',
                            memo: '입금',
                        }),
                        makeTransaction({
                            chargeId: 'g2-2026-03-reg-01',
                            id: 'g2-3-r-02',
                            date: '2026-03-01',
                            time: '13:20',
                            memberId: 502,
                            memberName: '강동원',
                            amount: 40000,
                            status: 'paid',
                            memo: '입금',
                        }),
                        makeTransaction({
                            chargeId: 'g2-2026-03-reg-01',
                            id: 'g2-3-r-03',
                            date: '2026-03-02',
                            time: '09:50',
                            memberId: 503,
                            memberName: '김소연',
                            amount: 40000,
                            status: 'unpaid',
                            memo: '미납',
                        }),
                    ],
                    totalDue: 120000,
                    totalPaid: 80000,
                    unpaidCount: 1,
                    paidCount: 2,
                    remainingAmount: 40000,
                    paidRatePercent: 67,
                },
                {
                    id: 'g2-2026-03-event-01',
                    groupId: 2,
                    type: 'event',
                    title: '생일 이벤트',
                    description: '단체 저녁식사',
                    month: '2026-03',
                    dueDate: '2026-03-22',
                    createdAt: '2026-03-03T16:00:00',
                    status: 'open',
                    memberStatuses: [
                        makeMemberStatus({ memberId: 601, memberName: '한지우', amountDue: 20000, amountPaid: 20000 }),
                        makeMemberStatus({ memberId: 602, memberName: '강동원', amountDue: 20000, amountPaid: 0 }),
                        makeMemberStatus({ memberId: 603, memberName: '김소연', amountDue: 20000, amountPaid: 0 }),
                    ],
                    transactions: [
                        makeTransaction({
                            chargeId: 'g2-2026-03-event-01',
                            id: 'g2-3-e-01',
                            date: '2026-03-02',
                            time: '10:05',
                            memberId: 601,
                            memberName: '한지우',
                            amount: 20000,
                            status: 'paid',
                            memo: '입금',
                        }),
                        makeTransaction({
                            chargeId: 'g2-2026-03-event-01',
                            id: 'g2-3-e-02',
                            date: '2026-03-03',
                            time: '18:05',
                            memberId: 602,
                            memberName: '강동원',
                            amount: 20000,
                            status: 'unpaid',
                            memo: '미납',
                        }),
                        makeTransaction({
                            chargeId: 'g2-2026-03-event-01',
                            id: 'g2-3-e-03',
                            date: '2026-03-03',
                            time: '18:10',
                            memberId: 603,
                            memberName: '김소연',
                            amount: 20000,
                            status: 'unpaid',
                            memo: '미납',
                        }),
                    ],
                    totalDue: 60000,
                    totalPaid: 20000,
                    unpaidCount: 2,
                    paidCount: 1,
                    remainingAmount: 40000,
                    paidRatePercent: 33,
                },
            ],
        },
        '2026-04': {
            charges: [
                {
                    id: 'g2-2026-04-reg-01',
                    groupId: 2,
                    type: 'regular',
                    title: '정기 회비',
                    description: '4월 정기 회비',
                    month: '2026-04',
                    dueDate: '2026-04-28',
                    createdAt: '2026-04-01T07:55:00',
                    status: 'open',
                    memberStatuses: [
                        makeMemberStatus({ memberId: 501, memberName: '한지우', amountDue: 40000, amountPaid: 0 }),
                        makeMemberStatus({ memberId: 502, memberName: '강동원', amountDue: 40000, amountPaid: 0 }),
                        makeMemberStatus({ memberId: 503, memberName: '김소연', amountDue: 40000, amountPaid: 0 }),
                    ],
                    transactions: [
                        makeTransaction({
                            chargeId: 'g2-2026-04-reg-01',
                            id: 'g2-4-r-01',
                            date: '2026-04-01',
                            time: '16:10',
                            memberId: 501,
                            memberName: '한지우',
                            amount: 40000,
                            status: 'unpaid',
                            memo: '미납',
                        }),
                        makeTransaction({
                            chargeId: 'g2-2026-04-reg-01',
                            id: 'g2-4-r-02',
                            date: '2026-04-02',
                            time: '09:10',
                            memberId: 502,
                            memberName: '강동원',
                            amount: 40000,
                            status: 'unpaid',
                            memo: '미납',
                        }),
                        makeTransaction({
                            chargeId: 'g2-2026-04-reg-01',
                            id: 'g2-4-r-03',
                            date: '2026-04-02',
                            time: '10:00',
                            memberId: 503,
                            memberName: '김소연',
                            amount: 40000,
                            status: 'unpaid',
                            memo: '미납',
                        }),
                    ],
                    totalDue: 120000,
                    totalPaid: 0,
                    unpaidCount: 3,
                    paidCount: 0,
                    remainingAmount: 120000,
                    paidRatePercent: 0,
                },
            ],
        },
    },
    3: {
        '2026-03': {
            charges: [
                {
                    id: 'g3-2026-03-reg-01',
                    groupId: 3,
                    type: 'regular',
                    title: '정기 회비',
                    description: '3월 정기 회비',
                    month: '2026-03',
                    dueDate: '2026-03-16',
                    createdAt: '2026-03-01T08:00:00',
                    status: 'open',
                    memberStatuses: [
                        makeMemberStatus({ memberId: 701, memberName: '김현우', amountDue: 30000, amountPaid: 30000 }),
                        makeMemberStatus({ memberId: 702, memberName: '이서윤', amountDue: 30000, amountPaid: 0 }),
                        makeMemberStatus({ memberId: 703, memberName: '황태현', amountDue: 30000, amountPaid: 0 }),
                    ],
                    transactions: [
                        makeTransaction({
                            chargeId: 'g3-2026-03-reg-01',
                            id: 'g3-3-r-01',
                            date: '2026-03-02',
                            time: '09:20',
                            memberId: 701,
                            memberName: '김현우',
                            amount: 30000,
                            status: 'paid',
                            memo: '입금',
                        }),
                        makeTransaction({
                            chargeId: 'g3-2026-03-reg-01',
                            id: 'g3-3-r-02',
                            date: '2026-03-04',
                            time: '10:03',
                            memberId: 702,
                            memberName: '이서윤',
                            amount: 30000,
                            status: 'unpaid',
                            memo: '미납',
                        }),
                        makeTransaction({
                            chargeId: 'g3-2026-03-reg-01',
                            id: 'g3-3-r-03',
                            date: '2026-03-04',
                            time: '11:15',
                            memberId: 703,
                            memberName: '황태현',
                            amount: 30000,
                            status: 'unpaid',
                            memo: '미납',
                        }),
                    ],
                    totalDue: 90000,
                    totalPaid: 30000,
                    unpaidCount: 2,
                    paidCount: 1,
                    remainingAmount: 60000,
                    paidRatePercent: 33,
                },
            ],
        },
    },
};

let billingStore = clone(initialBillingData);

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const normalizeMemberStatuses = (charge) => {
    const paidByMember = new Map();
    const latestPaidAt = new Map();

    charge.transactions.forEach((tx) => {
        if (tx.status !== 'paid') return;
        const previous = paidByMember.get(tx.memberId) || 0;
        paidByMember.set(tx.memberId, previous + (Number(tx.amount) || 0));

        const prevDate = latestPaidAt.get(tx.memberId);
        if (!prevDate || tx.date > prevDate) {
            latestPaidAt.set(tx.memberId, tx.date);
        }
    });

    charge.memberStatuses = charge.memberStatuses.map((member) => {
        const amountPaid = paidByMember.get(member.memberId) || 0;
        return {
            ...member,
            amountPaid,
            outstandingAmount: Math.max(Number(member.amountDue || 0) - amountPaid, 0),
            status: amountPaid >= Number(member.amountDue || 0) ? 'paid' : 'unpaid',
            paidAt: amountPaid > 0 ? (latestPaidAt.get(member.memberId) || member.paidAt || '') : '',
        };
    });
};

const recalcChargeSummary = (charge) => {
    if (!charge) return null;

    normalizeMemberStatuses(charge);

    const totalDue = charge.memberStatuses.reduce((sum, member) => sum + (Number(member.amountDue) || 0), 0);
    const totalPaid = charge.memberStatuses.reduce((sum, member) => sum + (Number(member.amountPaid) || 0), 0);
    const paidCount = charge.memberStatuses.filter((member) => member.status === 'paid').length;
    const unpaidCount = charge.memberStatuses.length - paidCount;

    return {
        ...charge,
        totalDue,
        totalPaid,
        paidCount,
        unpaidCount,
        remainingAmount: Math.max(totalDue - totalPaid, 0),
        paidRatePercent: totalDue > 0 ? Math.round((totalPaid / totalDue) * 100) : 0,
    };
};

const getMonthData = (groupId, month) => clone(billingStore?.[groupId]?.[month]) || null;

const syncMonth = (monthData) => {
    if (!monthData?.charges) return;
    monthData.charges = monthData.charges.map(recalcChargeSummary);
};

export const billingGroups = clone(MOCK_GROUPS);

export const getBillingOverview = async (groupId, month) => {
    await delay(120);

    const source = clone(getMonthData(groupId, month));
    if (!source) {
        return {
            groupId,
            month,
            regularSummary: null,
            chargeCountsByType: {
                regular: 0,
                always_on: 0,
                event: 0,
            },
        };
    }

    syncMonth(source);

    const regularCharge = source.charges.find((charge) => charge.type === 'regular') || null;
    const chargeCountsByType = {
        regular: 0,
        always_on: 0,
        event: 0,
    };

    source.charges.forEach((charge) => {
        if (chargeCountsByType[charge.type] !== undefined) {
            chargeCountsByType[charge.type] += 1;
        }
    });

    return {
        groupId,
        month,
        regularSummary: regularCharge ? {
            id: regularCharge.id,
            groupId: regularCharge.groupId,
            type: regularCharge.type,
            title: regularCharge.title,
            month: regularCharge.month,
            dueDate: regularCharge.dueDate,
            totalDue: Number(regularCharge.totalDue || 0),
            totalPaid: Number(regularCharge.totalPaid || 0),
            unpaidCount: Number(regularCharge.unpaidCount || 0),
            paidCount: Number(regularCharge.paidCount || 0),
            remainingAmount: Number(regularCharge.remainingAmount || 0),
            paidRatePercent: Number(regularCharge.paidRatePercent || 0),
            status: regularCharge.status || 'open',
            memberStatuses: clone(regularCharge.memberStatuses),
            transactions: clone(regularCharge.transactions),
        } : null,
        chargeCountsByType,
    };
};

export const getBillingCharges = async (groupId, month, type = 'all') => {
    await delay(120);

    const source = getMonthData(groupId, month);
    if (!source) return [];

    const charges = clone(source.charges || []).map(recalcChargeSummary);
    if (type === 'all') return charges;
    return charges.filter((charge) => charge.type === type);
};

export const getBillingChargeDetail = async (groupId, chargeId) => {
    await delay(80);

    const storeData = billingStore?.[groupId];
    if (!storeData) throw new Error('요청한 그룹을 찾지 못했습니다.');

    const charge = Object.values(storeData)
        .flatMap((monthData) => monthData.charges || [])
        .find((item) => item.id === chargeId);

    if (!charge) throw new Error('요청한 청구를 찾지 못했습니다.');

    return clone(recalcChargeSummary(charge));
};

export const updateBillingChargeTransactionStatus = async (groupId, chargeId, transactionId, status) => {
    await delay(120);

    const monthData = billingStore?.[groupId];
    if (!monthData) {
        throw new Error('요청한 그룹을 찾지 못했습니다.');
    }

    let found;
    Object.values(monthData).forEach((data) => {
        const charge = data.charges?.find((item) => item.id === chargeId);
        if (!charge) return;
        const tx = charge.transactions.find((txItem) => txItem.id === transactionId);
        if (!tx) return;
        tx.status = status;
        found = charge;
    });

    if (!found) {
        throw new Error('요청한 거래를 찾지 못했습니다.');
    }

    const updated = recalcChargeSummary(found);
    return clone(updated);
};

export const sendBillingChargeReminder = async (groupId, chargeId, memberId) => {
    await delay(120);
    const timestamp = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    return {
        ok: true,
        groupId,
        chargeId,
        memberId,
        sentAt: timestamp,
        message: '리마인드가 전송되었습니다.',
    };
};

export const createBillingCharge = async (groupId, chargeData) => {
    await delay(200);
    const year = new Date().getFullYear();
    const month = new Date().getMonth() + 1;
    const monthKey = toMonthKey(year, month);
    const chargeId = `event-${Date.now()}`;

    if (!billingStore[groupId]) {
        billingStore[groupId] = {};
    }
    if (!billingStore[groupId][monthKey]) {
        billingStore[groupId][monthKey] = { charges: [] };
    }

    const newCharge = {
        id: chargeId,
        groupId,
        type: 'event',
        title: chargeData.title || '랜덤 분배',
        description: chargeData.description || '랜덤 분배 결과 등록',
        month: monthKey,
        dueDate: '',
        createdAt: new Date().toISOString(),
        status: 'open',
        memberStatuses: chargeData.members.map(m => makeMemberStatus({
            memberId: m.id,
            memberName: m.name,
            amountDue: m.amount,
            amountPaid: 0,
            avatar: m.avatar
        })),
        transactions: [],
        totalDue: chargeData.members.reduce((sum, m) => sum + (m.amount || 0), 0),
        totalPaid: 0,
        unpaidCount: chargeData.members.length,
        paidCount: 0,
        remainingAmount: chargeData.members.reduce((sum, m) => sum + (m.amount || 0), 0),
        paidRatePercent: 0,
    };

    billingStore[groupId][monthKey].charges.push(newCharge);
    return clone(newCharge);
};

export { API_PATHS, toMonthKey, getMonthData };
