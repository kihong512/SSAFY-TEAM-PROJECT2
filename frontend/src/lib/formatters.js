export const moneyFormatter = new Intl.NumberFormat('ko-KR', {
    style: 'currency',
    currency: 'KRW',
    maximumFractionDigits: 0,
});

export const numberFormatter = new Intl.NumberFormat('ko-KR', {
    maximumFractionDigits: 0,
});

const relativeTimeFormatter = new Intl.RelativeTimeFormat('ko', {
    numeric: 'auto',
});

export function formatMoney(value) {
    return moneyFormatter.format(Number(value || 0));
}

export function formatNumber(value) {
    return numberFormatter.format(Number(value || 0));
}

export function formatDate(value) {
    if (!value) {
        return '-';
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleDateString('ko-KR');
}

export function formatDateTime(value) {
    if (!value) {
        return '-';
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleString('ko-KR');
}

export function formatRelativeTime(value) {
    if (!value) {
        return '-';
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return value;
    }

    const diffMs = date.getTime() - Date.now();
    const absMs = Math.abs(diffMs);

    if (absMs < 60 * 1000) {
        return '방금 전';
    }

    const units = [
        { unit: 'minute', ms: 60 * 1000, threshold: 60 },
        { unit: 'hour', ms: 60 * 60 * 1000, threshold: 24 },
        { unit: 'day', ms: 24 * 60 * 60 * 1000, threshold: 7 },
        { unit: 'week', ms: 7 * 24 * 60 * 60 * 1000, threshold: 5 },
        { unit: 'month', ms: 30 * 24 * 60 * 60 * 1000, threshold: 12 },
        { unit: 'year', ms: 365 * 24 * 60 * 60 * 1000, threshold: Infinity },
    ];

    for (const { unit, ms, threshold } of units) {
        const valueByUnit = diffMs / ms;
        if (Math.abs(valueByUnit) < threshold) {
            return relativeTimeFormatter.format(Math.round(valueByUnit), unit);
        }
    }

    return formatDateTime(value);
}

export function formatMonthKey(year, month) {
    return `${year}-${String(month).padStart(2, '0')}`;
}

export function groupBy(items, keySelector) {
    return items.reduce((accumulator, item) => {
        const key = keySelector(item);
        if (!accumulator[key]) {
            accumulator[key] = [];
        }
        accumulator[key].push(item);
        return accumulator;
    }, {});
}
