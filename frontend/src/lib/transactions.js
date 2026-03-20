import { groupBy } from './formatters';

export const TRANSACTION_TYPE_OPTIONS = [
    { value: '', label: '전체' },
    { value: '1', label: '입금' },
    { value: '2', label: '출금' },
];

export function isDepositTransaction(transactionType) {
    return String(transactionType ?? '') === '1';
}

export function getTransactionTypeLabel(transactionType) {
    if (isDepositTransaction(transactionType)) {
        return '입금';
    }

    if (String(transactionType ?? '') === '2') {
        return '출금';
    }

    return transactionType || '기타';
}

export function sortTransactions(transactions) {
    return [...transactions].sort((left, right) => {
        const leftKey = `${left.transactionDate || ''} ${left.transactionTime || ''}`;
        const rightKey = `${right.transactionDate || ''} ${right.transactionTime || ''}`;
        return rightKey.localeCompare(leftKey);
    });
}

export function groupTransactionsByDate(transactions) {
    const grouped = groupBy(sortTransactions(transactions), (item) => item.transactionDate || '날짜 미상');

    return Object.keys(grouped)
        .sort((left, right) => right.localeCompare(left))
        .map((date) => ({
            date,
            items: grouped[date],
        }));
}

export function buildCalendarSummaryFromTransactions(transactions) {
    return groupTransactionsByDate(transactions).map((group) => ({
        date: group.date,
        depositAmount: group.items
            .filter((item) => isDepositTransaction(item.transactionType))
            .reduce((sum, item) => sum + Number(item.transactionBalance || 0), 0),
        withdrawalAmount: group.items
            .filter((item) => !isDepositTransaction(item.transactionType))
            .reduce((sum, item) => sum + Number(item.transactionBalance || 0), 0),
    }));
}
