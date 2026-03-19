export function resolveMeetingIdFromQuery(rawMeetingId, meetings) {
    if (!Array.isArray(meetings) || meetings.length === 0) {
        return null;
    }

    const parsedMeetingId = Number(rawMeetingId);
    const hasMatchingMeeting = Number.isInteger(parsedMeetingId)
        && meetings.some((meeting) => Number(meeting.meetingId) === parsedMeetingId);

    if (hasMatchingMeeting) {
        return parsedMeetingId;
    }

    return Number(meetings[0].meetingId);
}

export function findMeetingById(meetings, meetingId) {
    return meetings.find((meeting) => Number(meeting.meetingId) === Number(meetingId)) ?? null;
}
