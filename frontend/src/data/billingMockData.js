const MOCK_GROUPS = [
    { id: 1, name: '번개 모임' },
    { id: 2, name: '스터디 그룹' },
    { id: 3, name: '원데이 여행' },
];

const API_PATHS = {
    status: (groupId, month) => `/api/groups/${groupId}/billing/status?month=${month}`,
    members: (groupId, month, status) =>
        `/api/groups/${groupId}/billing/members?month=${month}&status=${status || 'all'}`,
    transactions: (groupId, month, status) =>
        `/api/groups/${groupId}/billing/transactions?month=${month}&status=${status || 'all'}`,
    updateTransaction: (groupId, transactionId) =>
        `/api/groups/${groupId}/billing/transactions/${transactionId}`,
    reminder: (groupId, memberId) =>
        `/api/groups/${groupId}/billing/reminders/${memberId}`,
};

const toMonthKey = (year, month) => `${year}-${String(month).padStart(2, '0')}`;

const initialBillingData = {
    1: {
        '2026-03': {
            summary: {
                groupId: 1,
                month: '2026-03',
                totalDue: 270000,
                totalPaid: 135000,
                unpaidCount: 3,
                paidCount: 3,
                remainingAmount: 135000,
                dueDate: '2026-03-20',
                paidRatePercent: 50,
            },
            members: [
                { memberId: 101, memberName: '김하은', amountDue: 45000, amountPaid: 45000, status: 'paid', paidAt: '2026-03-03', avatar: '' },
                { memberId: 102, memberName: '박준서', amountDue: 45000, amountPaid: 0, status: 'unpaid', paidAt: '', avatar: '' },
                { memberId: 103, memberName: '이서연', amountDue: 45000, amountPaid: 45000, status: 'paid', paidAt: '2026-03-05', avatar: '' },
                { memberId: 104, memberName: '정다은', amountDue: 45000, amountPaid: 0, status: 'unpaid', paidAt: '', avatar: '' },
                { memberId: 105, memberName: '최민호', amountDue: 45000, amountPaid: 45000, status: 'paid', paidAt: '2026-03-11', avatar: '' },
                { memberId: 106, memberName: '최유진', amountDue: 45000, amountPaid: 0, status: 'unpaid', paidAt: '', avatar: '' },
            ],
            transactions: [
                { id: '1-3-01', date: '2026-03-02', time: '09:12', memberId: 101, memberName: '김하은', category: '회비', amount: 45000, status: 'paid', memo: '카드 자동결제', balanceAfter: 22500 },
                { id: '1-3-02', date: '2026-03-04', time: '12:40', memberId: 102, memberName: '박준서', category: '회비', amount: 45000, status: 'unpaid', memo: '입금 대기', balanceAfter: 112500 },
                { id: '1-3-03', date: '2026-03-05', time: '08:20', memberId: 103, memberName: '이서연', category: '회비', amount: 45000, status: 'paid', memo: '현금 결제', balanceAfter: 67500 },
                { id: '1-3-04', date: '2026-03-07', time: '19:10', memberId: 104, memberName: '정다은', category: '회비', amount: 45000, status: 'unpaid', memo: '입금 대기', balanceAfter: 45000 },
                { id: '1-3-05', date: '2026-03-11', time: '14:53', memberId: 105, memberName: '최민호', category: '회비', amount: 45000, status: 'paid', memo: '현금 결제', balanceAfter: 90000 },
                { id: '1-3-06', date: '2026-03-14', time: '15:04', memberId: 106, memberName: '최유진', category: '회비', amount: 45000, status: 'unpaid', memo: '입금 대기', balanceAfter: 45000 },
            ],
        },
        '2026-04': {
            summary: {
                groupId: 1,
                month: '2026-04',
                totalDue: 270000,
                totalPaid: 225000,
                unpaidCount: 1,
                paidCount: 5,
                remainingAmount: 45000,
                dueDate: '2026-04-20',
                paidRatePercent: 83,
            },
            members: [
                { memberId: 101, memberName: '김하은', amountDue: 45000, amountPaid: 45000, status: 'paid', paidAt: '2026-04-02', avatar: '' },
                { memberId: 102, memberName: '박준서', amountDue: 45000, amountPaid: 45000, status: 'paid', paidAt: '2026-04-02', avatar: '' },
                { memberId: 103, memberName: '이서연', amountDue: 45000, amountPaid: 45000, status: 'paid', paidAt: '2026-04-03', avatar: '' },
                { memberId: 104, memberName: '정다은', amountDue: 45000, amountPaid: 45000, status: 'paid', paidAt: '2026-04-03', avatar: '' },
                { memberId: 105, memberName: '최민호', amountDue: 45000, amountPaid: 45000, status: 'paid', paidAt: '2026-04-04', avatar: '' },
                { memberId: 106, memberName: '최유진', amountDue: 45000, amountPaid: 0, status: 'unpaid', paidAt: '', avatar: '' },
            ],
            transactions: [
                { id: '1-4-01', date: '2026-04-02', time: '10:22', memberId: 101, memberName: '김하은', category: '회비', amount: 45000, status: 'paid', memo: '카드 자동결제', balanceAfter: 11250 },
                { id: '1-4-02', date: '2026-04-02', time: '10:35', memberId: 102, memberName: '박준서', category: '회비', amount: 45000, status: 'paid', memo: '카드 자동결제', balanceAfter: 22500 },
                { id: '1-4-03', date: '2026-04-03', time: '09:20', memberId: 103, memberName: '이서연', category: '회비', amount: 45000, status: 'paid', memo: '계좌 이체', balanceAfter: 33750 },
                { id: '1-4-04', date: '2026-04-03', time: '09:21', memberId: 104, memberName: '정다은', category: '회비', amount: 45000, status: 'paid', memo: '카드 자동결제', balanceAfter: 45000 },
                { id: '1-4-05', date: '2026-04-04', time: '17:55', memberId: 105, memberName: '최민호', category: '회비', amount: 45000, status: 'paid', memo: '현금 결제', balanceAfter: 56250 },
                { id: '1-4-06', date: '2026-04-14', time: '13:21', memberId: 106, memberName: '최유진', category: '회비', amount: 45000, status: 'unpaid', memo: '입금 대기', balanceAfter: 67500 },
            ],
        },
    },
    2: {
        '2026-03': {
            summary: {
                groupId: 2,
                month: '2026-03',
                totalDue: 132000,
                totalPaid: 66000,
                unpaidCount: 3,
                paidCount: 3,
                remainingAmount: 66000,
                dueDate: '2026-03-28',
                paidRatePercent: 50,
            },
            members: [
                { memberId: 201, memberName: '정은지', amountDue: 22000, amountPaid: 22000, status: 'paid', paidAt: '2026-03-01', avatar: '' },
                { memberId: 202, memberName: '윤재', amountDue: 22000, amountPaid: 0, status: 'unpaid', paidAt: '', avatar: '' },
                { memberId: 203, memberName: '강민석', amountDue: 22000, amountPaid: 22000, status: 'paid', paidAt: '2026-03-02', avatar: '' },
                { memberId: 204, memberName: '박서연', amountDue: 22000, amountPaid: 0, status: 'unpaid', paidAt: '', avatar: '' },
                { memberId: 205, memberName: '이도현', amountDue: 22000, amountPaid: 22000, status: 'paid', paidAt: '2026-03-03', avatar: '' },
                { memberId: 206, memberName: '민수', amountDue: 22000, amountPaid: 0, status: 'unpaid', paidAt: '', avatar: '' },
            ],
            transactions: [
                { id: '2-3-01', date: '2026-03-01', time: '20:12', memberId: 201, memberName: '정은지', category: '회비', amount: 22000, status: 'paid', memo: '모임 납부', balanceAfter: 88000 },
                { id: '2-3-02', date: '2026-03-02', time: '21:30', memberId: 202, memberName: '윤재', category: '회비', amount: 22000, status: 'unpaid', memo: '입금 대기', balanceAfter: 66000 },
                { id: '2-3-03', date: '2026-03-02', time: '09:03', memberId: 203, memberName: '강민석', category: '식비', amount: 22000, status: 'paid', memo: '간편결제', balanceAfter: 44000 },
                { id: '2-3-04', date: '2026-03-03', time: '13:22', memberId: 204, memberName: '박서연', category: '회비', amount: 22000, status: 'unpaid', memo: '입금 대기', balanceAfter: 22000 },
                { id: '2-3-05', date: '2026-03-03', time: '13:45', memberId: 205, memberName: '이도현', category: '간식', amount: 22000, status: 'paid', memo: '현금 결제', balanceAfter: 0 },
                { id: '2-3-06', date: '2026-03-11', time: '16:01', memberId: 206, memberName: '민수', category: '식비', amount: 22000, status: 'unpaid', memo: '입금 대기', balanceAfter: 22000 },
            ],
        },
        '2026-04': {
            summary: {
                groupId: 2,
                month: '2026-04',
                totalDue: 132000,
                totalPaid: 132000,
                unpaidCount: 0,
                paidCount: 6,
                remainingAmount: 0,
                dueDate: '2026-04-28',
                paidRatePercent: 100,
            },
            members: [
                { memberId: 201, memberName: '정은지', amountDue: 22000, amountPaid: 22000, status: 'paid', paidAt: '2026-04-01', avatar: '' },
                { memberId: 202, memberName: '윤재', amountDue: 22000, amountPaid: 22000, status: 'paid', paidAt: '2026-04-01', avatar: '' },
                { memberId: 203, memberName: '강민석', amountDue: 22000, amountPaid: 22000, status: 'paid', paidAt: '2026-04-02', avatar: '' },
                { memberId: 204, memberName: '박서연', amountDue: 22000, amountPaid: 22000, status: 'paid', paidAt: '2026-04-02', avatar: '' },
                { memberId: 205, memberName: '이도현', amountDue: 22000, amountPaid: 22000, status: 'paid', paidAt: '2026-04-03', avatar: '' },
                { memberId: 206, memberName: '민수', amountDue: 22000, amountPaid: 22000, status: 'paid', paidAt: '2026-04-03', avatar: '' },
            ],
            transactions: [
                { id: '2-4-01', date: '2026-04-01', time: '09:12', memberId: 201, memberName: '정은지', category: '회비', amount: 22000, status: 'paid', memo: '자동이체', balanceAfter: 120000 },
                { id: '2-4-02', date: '2026-04-01', time: '09:45', memberId: 202, memberName: '윤재', category: '회비', amount: 22000, status: 'paid', memo: '카드 결제', balanceAfter: 98000 },
                { id: '2-4-03', date: '2026-04-02', time: '10:30', memberId: 203, memberName: '강민석', category: '식비', amount: 22000, status: 'paid', memo: '카카오페이', balanceAfter: 76000 },
                { id: '2-4-04', date: '2026-04-02', time: '12:11', memberId: 204, memberName: '박서연', category: '회비', amount: 22000, status: 'paid', memo: '카드 결제', balanceAfter: 54000 },
                { id: '2-4-05', date: '2026-04-03', time: '15:43', memberId: 205, memberName: '이도현', category: '간식', amount: 22000, status: 'paid', memo: '현금 결제', balanceAfter: 32000 },
                { id: '2-4-06', date: '2026-04-03', time: '19:55', memberId: 206, memberName: '민수', category: '회비', amount: 22000, status: 'paid', memo: '입금 완료', balanceAfter: 10000 },
            ],
        },
    },
    3: {
        '2026-03': {
            summary: {
                groupId: 3,
                month: '2026-03',
                totalDue: 90000,
                totalPaid: 15000,
                unpaidCount: 4,
                paidCount: 1,
                remainingAmount: 75000,
                dueDate: '2026-03-30',
                paidRatePercent: 17,
            },
            members: [
                { memberId: 301, memberName: '영희', amountDue: 15000, amountPaid: 15000, status: 'paid', paidAt: '2026-03-02', avatar: '' },
                { memberId: 302, memberName: '민아', amountDue: 15000, amountPaid: 0, status: 'unpaid', paidAt: '', avatar: '' },
                { memberId: 303, memberName: '서연', amountDue: 15000, amountPaid: 0, status: 'unpaid', paidAt: '', avatar: '' },
                { memberId: 304, memberName: '우진', amountDue: 15000, amountPaid: 0, status: 'unpaid', paidAt: '', avatar: '' },
                { memberId: 305, memberName: '지수', amountDue: 15000, amountPaid: 0, status: 'unpaid', paidAt: '', avatar: '' },
                { memberId: 306, memberName: '승현', amountDue: 15000, amountPaid: 0, status: 'unpaid', paidAt: '', avatar: '' },
            ],
            transactions: [
                { id: '3-3-01', date: '2026-03-02', time: '10:10', memberId: 301, memberName: '영희', category: '회비', amount: 15000, status: 'paid', memo: '회비 납부', balanceAfter: 75000 },
                { id: '3-3-02', date: '2026-03-04', time: '11:10', memberId: 302, memberName: '민아', category: '회비', amount: 15000, status: 'unpaid', memo: '입금 대기', balanceAfter: 60000 },
                { id: '3-3-03', date: '2026-03-07', time: '16:11', memberId: 303, memberName: '서연', category: '회비', amount: 15000, status: 'unpaid', memo: '입금 대기', balanceAfter: 45000 },
                { id: '3-3-04', date: '2026-03-11', time: '09:05', memberId: 304, memberName: '우진', category: '회비', amount: 15000, status: 'unpaid', memo: '입금 대기', balanceAfter: 30000 },
                { id: '3-3-05', date: '2026-03-18', time: '13:20', memberId: 305, memberName: '지수', category: '회비', amount: 15000, status: 'unpaid', memo: '입금 대기', balanceAfter: 15000 },
                { id: '3-3-06', date: '2026-03-20', time: '15:30', memberId: 306, memberName: '승현', category: '회비', amount: 15000, status: 'unpaid', memo: '입금 대기', balanceAfter: 0 },
            ],
        },
        '2026-04': {
            summary: {
                groupId: 3,
                month: '2026-04',
                totalDue: 90000,
                totalPaid: 0,
                unpaidCount: 6,
                paidCount: 0,
                remainingAmount: 90000,
                dueDate: '2026-04-30',
                paidRatePercent: 0,
            },
            members: [
                { memberId: 301, memberName: '영희', amountDue: 15000, amountPaid: 0, status: 'unpaid', paidAt: '', avatar: '' },
                { memberId: 302, memberName: '민아', amountDue: 15000, amountPaid: 0, status: 'unpaid', paidAt: '', avatar: '' },
                { memberId: 303, memberName: '서연', amountDue: 15000, amountPaid: 0, status: 'unpaid', paidAt: '', avatar: '' },
                { memberId: 304, memberName: '우진', amountDue: 15000, amountPaid: 0, status: 'unpaid', paidAt: '', avatar: '' },
                { memberId: 305, memberName: '지수', amountDue: 15000, amountPaid: 0, status: 'unpaid', paidAt: '', avatar: '' },
                { memberId: 306, memberName: '승현', amountDue: 15000, amountPaid: 0, status: 'unpaid', paidAt: '', avatar: '' },
            ],
            transactions: [
                { id: '3-4-01', date: '2026-04-01', time: '10:10', memberId: 301, memberName: '영희', category: '회비', amount: 15000, status: 'unpaid', memo: '입금 대기', balanceAfter: 75000 },
                { id: '3-4-02', date: '2026-04-03', time: '14:10', memberId: 302, memberName: '민아', category: '회비', amount: 15000, status: 'unpaid', memo: '입금 대기', balanceAfter: 60000 },
            ],
        },
    },
};

let billingStore = JSON.parse(JSON.stringify(initialBillingData));

const clone = (value) => JSON.parse(JSON.stringify(value));

const calcSummary = (groupMonthData, groupId, month) => {
    const members = groupMonthData.members || [];
    const transactions = groupMonthData.transactions || [];
    const totalDue = members.reduce((sum, member) => sum + (Number(member.amountDue) || 0), 0);
    const totalPaid = transactions
        .filter((tx) => tx.status === 'paid')
        .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
    const paidMembers = members
        .map((member) => ({ ...member }))
        .filter((member) => member.status === 'paid')
        .length;

    return {
        groupId,
        month,
        totalDue,
        totalPaid,
        unpaidCount: members.length - paidMembers,
        paidCount: paidMembers,
        remainingAmount: totalDue - totalPaid,
        dueDate: groupMonthData.summary?.dueDate || `${month}-01`,
        paidRatePercent: totalDue > 0 ? Math.round((totalPaid / totalDue) * 100) : 0,
    };
};

const syncMemberStatuses = (groupMonthData) => {
    const paidByMember = new Map();
    groupMonthData.transactions.forEach((tx) => {
        if (tx.status !== 'paid') return;
        const previous = paidByMember.get(tx.memberId) || 0;
        paidByMember.set(tx.memberId, previous + (Number(tx.amount) || 0));
    });

    const latestPaidDate = new Map();
    groupMonthData.transactions
        .filter((tx) => tx.status === 'paid')
        .forEach((tx) => {
            const prev = latestPaidDate.get(tx.memberId);
            if (!prev || tx.date > prev) {
                latestPaidDate.set(tx.memberId, tx.date);
            }
        });

    groupMonthData.members = groupMonthData.members.map((member) => {
        const amountPaid = paidByMember.get(member.memberId) || 0;
        const paidAt = latestPaidDate.get(member.memberId) || member.paidAt || '';
        return {
            ...member,
            amountPaid,
            status: amountPaid >= member.amountDue ? 'paid' : 'unpaid',
            paidAt,
        };
    });
};

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const billingGroups = clone(MOCK_GROUPS);

export const getBillingSummary = async (groupId, month) => {
    await delay(120);
    const groupData = billingStore?.[groupId]?.[month];
    if (!groupData) {
        return {
            groupId,
            month,
            totalDue: 0,
            totalPaid: 0,
            unpaidCount: 0,
            paidCount: 0,
            remainingAmount: 0,
            dueDate: `${month}-01`,
            paidRatePercent: 0,
        };
    }
    return calcSummary(groupData, groupId, month);
};

export const getBillingMembers = async (groupId, month, status = 'all') => {
    await delay(120);
    const groupData = billingStore?.[groupId]?.[month];
    if (!groupData) {
        return [];
    }
    syncMemberStatuses(groupData);
    return status === 'all'
        ? clone(groupData.members)
        : clone(groupData.members.filter((member) => member.status === status));
};

export const getBillingTransactions = async (groupId, month, status = 'all') => {
    await delay(120);
    const groupData = billingStore?.[groupId]?.[month];
    if (!groupData) {
        return [];
    }
    return status === 'all'
        ? clone(groupData.transactions)
        : clone(groupData.transactions.filter((transaction) => transaction.status === status));
};

export const updateBillingTransactionStatus = async (groupId, month, transactionId, status) => {
    await delay(120);
    const groupData = billingStore?.[groupId]?.[month];
    if (!groupData) {
        throw new Error('해당 그룹의 납부 데이터를 찾을 수 없습니다.');
    }

    const transaction = groupData.transactions.find((item) => item.id === transactionId);
    if (!transaction) {
        throw new Error('해당 거래를 찾을 수 없습니다.');
    }

    transaction.status = status;
    syncMemberStatuses(groupData);
    groupData.summary = calcSummary(groupData, groupId, month);
    return {
        ...groupData,
        summary: clone(groupData.summary),
        members: clone(groupData.members),
        transactions: clone(groupData.transactions),
    };
};

export const sendBillingReminder = async (groupId, memberId) => {
    await delay(120);
    const timestamp = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    return {
        ok: true,
        groupId,
        memberId,
        sentAt: timestamp,
        message: '리마인드 알림이 전송되었습니다.',
    };
};

export { API_PATHS, toMonthKey };
