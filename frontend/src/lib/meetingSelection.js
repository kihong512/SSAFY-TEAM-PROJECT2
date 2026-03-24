export function resolveMeetingIdFromQuery(rawMeetingId, meetings) {
    if (!Array.isArray(meetings) || meetings.length === 0) {
        return null;
    }

    const parsedMeetingId = Number(rawMeetingId);
    if (!Number.isInteger(parsedMeetingId)) {
        return Number(meetings[0].meetingId || meetings[0].id);
    }

    const matchingMeeting = meetings.find((meeting) => {
        const mid = Number(meeting.meetingId || meeting.id);
        return mid === parsedMeetingId;
    });

    if (matchingMeeting) {
        return Number(matchingMeeting.meetingId || matchingMeeting.id);
    }

    return Number(meetings[0].meetingId || meetings[0].id);
}

export function findMeetingById(meetings, meetingId) {
    if (!Array.isArray(meetings)) return null;
    const targetId = Number(meetingId);
    return meetings.find((meeting) => Number(meeting.meetingId || meeting.id) === targetId) ?? null;
}
