package com.backend.domain.meeting.service;

import com.backend.domain.account.entity.Account;
import com.backend.domain.account.repository.AccountRepository;
import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.meeting.entity.MeetingMember;
import com.backend.domain.meeting.entity.MeetingRole;
import com.backend.domain.meeting.repository.MeetingMemberRepository;
import com.backend.domain.meeting.repository.MeetingRepository;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MeetingService {

    private final MeetingRepository meetingRepository;
    private final MeetingMemberRepository meetingMemberRepository;
    private final AccountRepository accountRepository;
    private final UserQueryService userQueryService;

    @Transactional
    public com.backend.domain.meeting.dto.response.CreateResponse createMeeting(Long userId, com.backend.domain.meeting.dto.request.CreateRequest request) {
        User user = userQueryService.getByIdOrThrow(userId);
        Account meetingAccount = getOwnedAccount(userId, request.meetingAccountId());
        validateMeetingAccountLink(meetingAccount.getAccountId(), null);

        Meeting meeting = meetingRepository.save(Meeting.create(
                request.title(),
                request.description(),
                request.coverImg(),
                request.duesAmount(),
                request.duesDay(),
                request.lateInterestRate(),
                meetingAccount
        ));
        meetingMemberRepository.save(MeetingMember.create(meeting, user, MeetingRole.OWNER));
        return new com.backend.domain.meeting.dto.response.CreateResponse(meeting.getMeetingId(), meeting.getInviteCode());
    }

    @Transactional
    public void updateMeeting(Long userId, Long meetingId, com.backend.domain.meeting.dto.request.UpdateRequest request) {
        Meeting meeting = getOwnedMeeting(userId, meetingId);
        Account meetingAccount = getOwnedAccount(userId, request.meetingAccountId());
        validateMeetingAccountLink(meetingAccount.getAccountId(), meetingId);
        meeting.updateInfo(
                request.title(),
                request.description(),
                request.coverImg(),
                request.duesAmount(),
                request.duesDay(),
                request.lateInterestRate(),
                meetingAccount
        );
    }

    public com.backend.domain.meeting.dto.response.DetailResponse getMeeting(Long userId, Long meetingId) {
        ensureActiveMember(userId, meetingId);
        Meeting meeting = meetingRepository.findByMeetingIdAndStatusNot(meetingId, "DELETED")
                .orElseThrow(() -> new BusinessException(ErrorCode.MEETING_NOT_FOUND));
        List<com.backend.domain.meeting.dto.response.MemberSummary> members = meetingMemberRepository.findAllByMeetingMeetingIdAndStatusOrderByCreatedAtAsc(meetingId, "ACTIVE")
                .stream()
                .map(member -> new com.backend.domain.meeting.dto.response.MemberSummary(
                        member.getUser().getUserId(),
                        member.getUser().getName(),
                        member.getUser().getProfileImg(),
                        member.getRole().name()
                ))
                .toList();
        return new com.backend.domain.meeting.dto.response.DetailResponse(meeting.getTitle(), meeting.getInviteCode(), members);
    }

    @Transactional
    public com.backend.domain.meeting.dto.response.JoinResponse joinMeeting(Long userId, String inviteCode) {
        Meeting meeting = meetingRepository.findByInviteCodeAndStatus(inviteCode, "ACTIVE")
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_INVITE_CODE));
        if (meetingMemberRepository.existsByMeetingMeetingIdAndUserUserIdAndStatus(meeting.getMeetingId(), userId, "ACTIVE")) {
            throw new BusinessException(ErrorCode.DUPLICATE_MEETING_MEMBER);
        }
        User user = userQueryService.getByIdOrThrow(userId);
        meetingMemberRepository.save(MeetingMember.create(meeting, user, MeetingRole.MEMBER));
        return new com.backend.domain.meeting.dto.response.JoinResponse(meeting.getMeetingId());
    }

    public List<com.backend.domain.meeting.dto.response.MeetingSummary> getMyMeetings(Long userId, int memberLimit) {
        return meetingMemberRepository.findAllByUserUserIdAndStatusOrderByCreatedAtDesc(userId, "ACTIVE")
                .stream()
                .map(member -> toSummary(member, memberLimit))
                .toList();
    }

    @Transactional
    public void deleteMeeting(Long userId, Long meetingId) {
        Meeting meeting = getOwnedMeeting(userId, meetingId);
        meeting.delete();
    }

    public List<com.backend.domain.meeting.dto.response.MemberSummary> getMembers(Long userId, Long meetingId) {
        ensureActiveMember(userId, meetingId);
        return meetingMemberRepository.findAllByMeetingMeetingIdAndStatusOrderByCreatedAtAsc(meetingId, "ACTIVE")
                .stream()
                .map(member -> new com.backend.domain.meeting.dto.response.MemberSummary(
                        member.getUser().getUserId(),
                        member.getUser().getName(),
                        member.getUser().getProfileImg(),
                        member.getRole().name()
                ))
                .toList();
    }

    public Meeting getMeetingEntity(Long meetingId) {
        return meetingRepository.findByMeetingIdAndStatusNot(meetingId, "DELETED")
                .orElseThrow(() -> new BusinessException(ErrorCode.MEETING_NOT_FOUND));
    }

    public Meeting ensureActiveMember(Long userId, Long meetingId) {
        MeetingMember member = meetingMemberRepository.findByMeetingMeetingIdAndUserUserIdAndStatus(meetingId, userId, "ACTIVE")
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_MEETING_MEMBER));
        return member.getMeeting();
    }

    public MeetingMember getMembership(Long userId, Long meetingId) {
        return meetingMemberRepository.findByMeetingMeetingIdAndUserUserIdAndStatus(meetingId, userId, "ACTIVE")
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_MEETING_MEMBER));
    }

    private Meeting getOwnedMeeting(Long userId, Long meetingId) {
        MeetingMember member = getMembership(userId, meetingId);
        if (member.getRole() != MeetingRole.OWNER) {
            throw new BusinessException(ErrorCode.NOT_MEETING_OWNER);
        }
        return member.getMeeting();
    }

    private Account getOwnedAccount(Long userId, Long accountId) {
        Account account = accountRepository.findByAccountIdAndStatus(accountId, "ACTIVE")
                .orElseThrow(() -> new BusinessException(ErrorCode.ACCOUNT_NOT_FOUND));
        if (!account.getUser().getUserId().equals(userId)) {
            throw new BusinessException(ErrorCode.ACCOUNT_NOT_OWNED);
        }
        if (!account.isVerified()) {
            throw new BusinessException(ErrorCode.ACCOUNT_NOT_VERIFIED);
        }
        return account;
    }

    private void validateMeetingAccountLink(Long accountId, Long meetingId) {
        boolean alreadyLinked = meetingId == null
                ? meetingRepository.existsByMeetingAccountAccountIdAndStatus(accountId, "ACTIVE")
                : meetingRepository.existsByMeetingAccountAccountIdAndStatusAndMeetingIdNot(accountId, "ACTIVE", meetingId);
        if (alreadyLinked) {
            throw new BusinessException(ErrorCode.ACCOUNT_ALREADY_LINKED);
        }
    }

    private com.backend.domain.meeting.dto.response.MeetingSummary toSummary(MeetingMember member, int memberLimit) {
        Meeting meeting = member.getMeeting();
        List<com.backend.domain.meeting.dto.response.MemberPreview> previews = meetingMemberRepository.findAllByMeetingMeetingIdAndStatusOrderByCreatedAtAsc(meeting.getMeetingId(), "ACTIVE")
                .stream()
                .limit(Math.max(memberLimit, 1))
                .map(meetingMember -> new com.backend.domain.meeting.dto.response.MemberPreview(
                        meetingMember.getUser().getUserId(),
                        meetingMember.getUser().getName(),
                        meetingMember.getUser().getProfileImg()
                ))
                .toList();
        int totalMemberCount = meetingMemberRepository.findAllByMeetingMeetingIdAndStatusOrderByCreatedAtAsc(meeting.getMeetingId(), "ACTIVE").size();
        return new com.backend.domain.meeting.dto.response.MeetingSummary(
                meeting.getMeetingId(),
                meeting.getTitle(),
                meeting.getMeetingAccount() != null ? meeting.getMeetingAccount().getAccountBalance() : 0L,
                previews,
                Math.max(totalMemberCount - previews.size(), 0),
                member.getRole().name()
        );
    }
}
