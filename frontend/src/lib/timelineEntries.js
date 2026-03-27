import { buildApiUrl } from './apiClient';

function padNumber(value) {
    return String(value).padStart(2, '0');
}

function toDate(value) {
    if (!value) {
        return null;
    }

    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateParts(date) {
    return `${date.getFullYear()}.${padNumber(date.getMonth() + 1)}.${padNumber(date.getDate())}`;
}

function formatTimeParts(date) {
    return `${padNumber(date.getHours())}:${padNumber(date.getMinutes())}`;
}

function normalizeHashtag(tag) {
    if (!tag) {
        return '';
    }

    const trimmed = String(tag).trim();
    if (!trimmed) {
        return '';
    }

    return trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
}

export function parseHashtagInput(value) {
    if (!value) {
        return [];
    }

    return value
        .split(/[,\s]+/)
        .map((tag) => normalizeHashtag(tag))
        .filter(Boolean);
}

export function normalizeTimelineComment(comment) {
    return {
        commentId: comment?.commentId ?? null,
        userId: comment?.userId ?? null,
        authorName: comment?.authorName || '알 수 없음',
        content: comment?.content || '',
        createdAt: comment?.createdAt || null,
    };
}

export function normalizeTimelinePost(post) {
    const postDate = toDate(post?.postDate ?? post?.createdAt);
    const normalizedImages = Array.isArray(post?.images)
        ? post.images.filter(Boolean).map((imageUrl) => buildApiUrl(imageUrl))
        : [];

    return {
        postId: post?.postId ?? null,
        transactionUniqueNo: post?.transactionUniqueNo || '',
        authorId: post?.authorId ?? null,
        authorName: post?.authorName || '알 수 없음',
        title: post?.title || '제목 없음',
        status: post?.status || '',
        createdAt: post?.createdAt || null,
        postDate: post?.postDate || null,
        date: postDate ? formatDateParts(postDate) : '-',
        dateInput: postDate ? `${postDate.getFullYear()}-${padNumber(postDate.getMonth() + 1)}-${padNumber(postDate.getDate())}` : '',
        time: postDate ? formatTimeParts(postDate) : '00:00',
        timeInput: postDate ? formatTimeParts(postDate) : '',
        hashtags: Array.isArray(post?.hashtags) ? post.hashtags.map((tag) => normalizeHashtag(tag)).filter(Boolean) : [],
        roadAddress: post?.roadAddress || '',
        address: post?.address || '',
        displayAddress: post?.roadAddress || post?.address || '',
        content: post?.content || '',
        spentAmount: post?.spentAmount ?? null,
        latitude: Number.isFinite(Number(post?.latitude)) ? Number(post.latitude) : null,
        longitude: Number.isFinite(Number(post?.longitude)) ? Number(post.longitude) : null,
        location:
            Number.isFinite(Number(post?.latitude)) && Number.isFinite(Number(post?.longitude))
                ? {
                      lat: Number(post.latitude),
                      lng: Number(post.longitude),
                  }
                : null,
        images: normalizedImages,
        comments: Array.isArray(post?.comments) ? post.comments.map(normalizeTimelineComment) : [],
    };
}

export function normalizeTimelinePosts(posts) {
    if (!Array.isArray(posts)) {
        return [];
    }

    return posts.map(normalizeTimelinePost);
}

export function createTimelineFormState(post = null) {
    const now = new Date();
    const defaultDate = `${now.getFullYear()}-${padNumber(now.getMonth() + 1)}-${padNumber(now.getDate())}`;
    const defaultTime = `${padNumber(now.getHours())}:${padNumber(now.getMinutes())}`;

    return {
        title: post?.title || '',
        roadAddress: post?.roadAddress || '',
        address: post?.address || '',
        date: post?.dateInput || defaultDate,
        time: post?.timeInput || defaultTime,
        content: post?.content || '',
        spentAmount: post?.spentAmount == null ? '' : String(post.spentAmount),
        latitude: post?.latitude == null ? '' : String(post.latitude),
        longitude: post?.longitude == null ? '' : String(post.longitude),
        hashtagsText: Array.isArray(post?.hashtags) ? post.hashtags.join(', ') : '',
        images: [],
    };
}

export function toTimelinePayload(formState) {
    const normalizedTime = formState.time && formState.time.length === 5 ? `${formState.time}:00` : formState.time;

    return {
        title: formState.title.trim(),
        roadAddress: formState.roadAddress.trim(),
        date: formState.date,
        time: normalizedTime,
        content: formState.content.trim(),
        spentAmount: formState.spentAmount ? Number(formState.spentAmount) : undefined,
        latitude: formState.latitude ? Number(formState.latitude) : undefined,
        longitude: formState.longitude ? Number(formState.longitude) : undefined,
        address: formState.address.trim(),
        hashtags: parseHashtagInput(formState.hashtagsText),
        images: Array.isArray(formState.images) ? formState.images : [],
    };
}

export function createTimelineFilterState(searchParams) {
    return {
        startDate: searchParams.get('startDate') || '',
        endDate: searchParams.get('endDate') || '',
        hashtagsText: searchParams.get('hashtags') || '',
    };
}
