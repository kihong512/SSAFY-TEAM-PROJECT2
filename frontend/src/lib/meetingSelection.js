function parseMeetingId(meetingId) {
    const parsedMeetingId = Number(meetingId);
    return Number.isInteger(parsedMeetingId) && parsedMeetingId > 0 ? parsedMeetingId : null;
}

function getMeetingNumericId(meeting) {
    return parseMeetingId(meeting?.meetingId ?? meeting?.id);
}

export function findMeetingById(meetings, meetingId) {
    if (!Array.isArray(meetings)) {
        return null;
    }

    const targetId = parseMeetingId(meetingId);
    if (!targetId) {
        return null;
    }

    return meetings.find((meeting) => getMeetingNumericId(meeting) === targetId) ?? null;
}

export function resolveMeetingIdFromQuery(rawMeetingId, meetings, preferredMeetingId = null) {
    if (!Array.isArray(meetings) || meetings.length === 0) {
        return null;
    }

    const requestedMeetingId = parseMeetingId(rawMeetingId);
    const matchingMeeting = findMeetingById(meetings, requestedMeetingId);
    if (matchingMeeting) {
        return getMeetingNumericId(matchingMeeting);
    }

    const preferredMeeting = findMeetingById(meetings, preferredMeetingId);
    if (preferredMeeting) {
        return getMeetingNumericId(preferredMeeting);
    }

    return getMeetingNumericId(meetings[0]);
}

export function getStoredMeetingId(storage = typeof window !== 'undefined' ? window.localStorage : null) {
    if (!storage || typeof storage.getItem !== 'function') {
        return null;
    }

    const deletedIds = new Set(
        JSON.parse(storage.getItem('deletedGroupIds') || '[]').map((meetingId) => String(meetingId)),
    );

    const storedMeetingIds = [
        storage.getItem('lastVisitedGroupId'),
        storage.getItem('lastViewedGroupId'),
    ];

    for (const meetingId of storedMeetingIds) {
        const normalizedMeetingId = parseMeetingId(meetingId);
        if (!normalizedMeetingId) {
            continue;
        }

        if (deletedIds.has(String(normalizedMeetingId))) {
            continue;
        }

        return normalizedMeetingId;
    }

    return null;
}

export function resolveCurrentMeetingId(pathname, search = '', fallbackMeetingId = null) {
    const queryParams = new URLSearchParams(search);
    const queryMeetingId = parseMeetingId(queryParams.get('groupId'));
    if (queryMeetingId) {
        return queryMeetingId;
    }

    const pathnameMatch = pathname.match(/^\/groups\/(\d+)(?:\/|$)/);
    if (pathnameMatch) {
        return parseMeetingId(pathnameMatch[1]);
    }

    return parseMeetingId(fallbackMeetingId);
}

export function buildMeetingQueryPath(basePath, meetingId, parameterName = 'groupId') {
    const normalizedMeetingId = parseMeetingId(meetingId);
    if (!normalizedMeetingId) {
        return basePath;
    }

    const [pathWithSearch, hash = ''] = basePath.split('#');
    const [pathname, rawSearch = ''] = pathWithSearch.split('?');
    const nextQueryParams = new URLSearchParams(rawSearch);
    nextQueryParams.set(parameterName, String(normalizedMeetingId));

    const nextSearch = nextQueryParams.toString();
    return `${pathname}?${nextSearch}${hash ? `#${hash}` : ''}`;
}
