function toComparableDate(dateValue) {
    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    date.setHours(0, 0, 0, 0);
    return date;
}

function padNumber(value) {
    return String(value).padStart(2, '0');
}

function formatDateParts(date) {
    return `${date.getFullYear()}.${padNumber(date.getMonth() + 1)}.${padNumber(date.getDate())}`;
}

function formatTimeParts(date) {
    return `${padNumber(date.getHours())}:${padNumber(date.getMinutes())}`;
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

function formatCommentItem(comment) {
    const createdAt = comment?.createdAt ? new Date(comment.createdAt) : null;
    const isValidCreatedAt = createdAt && !Number.isNaN(createdAt.getTime());

    return {
        id: comment?.commentId ?? null,
        commentId: comment?.commentId ?? null,
        userId: comment?.userId ?? null,
        author: comment?.authorName || '알 수 없음',
        text: comment?.content || '',
        createdAt: comment?.createdAt || null,
        date: isValidCreatedAt ? formatDateParts(createdAt) : '',
        time: isValidCreatedAt ? formatTimeParts(createdAt) : '',
    };
}

export function toTimelineCardItem(post, { formatMoney }) {
    const spentAmount =
        post?.spentAmount == null || Number.isNaN(Number(post.spentAmount))
            ? null
            : Number(post.spentAmount);
    const amountText =
        spentAmount == null ? '' : `-${formatMoney(Math.abs(spentAmount))}`;

    return {
        id: post?.postId ?? null,
        postId: post?.postId ?? null,
        transactionUniqueNo: post?.transactionUniqueNo || '',
        authorId: post?.authorId ?? null,
        authorName: post?.authorName || '알 수 없음',
        title: post?.title || '제목 없음',
        date: post?.date || '-',
        dateInput: post?.dateInput || '',
        time: post?.time || '00:00',
        timeInput: post?.timeInput || '',
        roadAddress: post?.roadAddress || '',
        rawAddress: post?.address || '',
        address: post?.displayAddress || post?.address || '',
        displayAddress: post?.displayAddress || post?.address || '',
        location: post?.location || null,
        amount: amountText,
        spentAmount,
        description: post?.content || '',
        images: Array.isArray(post?.images) ? post.images : [],
        hashtags: Array.isArray(post?.hashtags) ? post.hashtags : [],
        status: post?.status || '',
        createdAt: post?.createdAt || null,
        imageText: '사진 업로드 하기',
        comments: Array.isArray(post?.comments) ? post.comments.map(formatCommentItem) : [],
    };
}

export function toTimelineCardItems(posts, options) {
    if (!Array.isArray(posts)) {
        return [];
    }

    return posts.map((post) => toTimelineCardItem(post, options));
}
