function toComparableDate(dateValue) {
    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    date.setHours(0, 0, 0, 0);
    return date;
}

export function parseTimelineDate(dateString) {
    if (!dateString) {
        return null;
    }

    return toComparableDate(`${dateString.replace(/\./g, '-')}T00:00:00`);
}

export function parseTimelineDateTime(dateString, timeString = '00:00') {
    if (!dateString) {
        return null;
    }

    const normalizedTime = /^\d{2}:\d{2}$/.test(timeString ?? '') ? timeString : '00:00';
    const date = new Date(`${dateString.replace(/\./g, '-')}T${normalizedTime}:00`);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    return date;
}

export function sortTimelineEntriesChronologically(entries) {
    return [...entries].sort((left, right) => {
        const leftDate = parseTimelineDateTime(left.date, left.time)?.getTime() ?? 0;
        const rightDate = parseTimelineDateTime(right.date, right.time)?.getTime() ?? 0;

        return leftDate - rightDate;
    });
}

export function sortTimelineEntriesReverseChronologically(entries) {
    return sortTimelineEntriesChronologically(entries).reverse();
}

export function filterTimelineEntries(
    entries,
    { selectedHashtags = [], startDate = '', endDate = '' } = {},
) {
    const start = startDate ? toComparableDate(`${startDate}T00:00:00`) : null;
    const end = endDate ? toComparableDate(`${endDate}T00:00:00`) : null;

    return entries.filter((entry) => {
        const matchesHashtags =
            selectedHashtags.length === 0 ||
            (entry.hashtags ?? []).some((tag) => selectedHashtags.includes(tag));

        if (!matchesHashtags) {
            return false;
        }

        const entryDate = parseTimelineDate(entry.date);
        if (!entryDate) {
            return false;
        }

        if (start && entryDate < start) {
            return false;
        }

        if (end && entryDate > end) {
            return false;
        }

        return true;
    });
}

export function getUniqueTimelineHashtags(entries) {
    return [...new Set(entries.flatMap((entry) => entry.hashtags ?? []))].sort((left, right) =>
        left.localeCompare(right, 'ko'),
    );
}

export function getShortTimelineAddress(address) {
    if (!address) {
        return '';
    }

    const bracketMatch = address.match(/\((.*)\)/);
    if (bracketMatch?.[1]) {
        return bracketMatch[1];
    }

    return address;
}

export function toDateInputValue(dateString) {
    return dateString ? dateString.replace(/\./g, '-') : '';
}
