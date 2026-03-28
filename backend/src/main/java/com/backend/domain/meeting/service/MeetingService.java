package com.backend.domain.meeting.service;

import com.backend.domain.account.entity.Account;
import com.backend.domain.account.entity.AccountType;
import com.backend.domain.account.repository.AccountRepository;
import com.backend.domain.meeting.dto.request.CreateRequest;
import com.backend.domain.meeting.dto.request.MeetingPatchRequest;
import com.backend.domain.meeting.dto.response.CreateResponse;
import com.backend.domain.meeting.dto.response.DetailResponse;
import com.backend.domain.meeting.dto.response.JoinResponse;
import com.backend.domain.meeting.dto.response.MeetingSummary;
import com.backend.domain.meeting.dto.response.MemberPreview;
import com.backend.domain.meeting.dto.response.MemberSummary;
import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.meeting.entity.MeetingMember;
import com.backend.domain.meeting.entity.MeetingRole;
import com.backend.domain.meeting.repository.MeetingMemberRepository;
import com.backend.domain.meeting.repository.MeetingRepository;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.global.ssafy.SsafyApiClient;
import com.backend.global.ssafy.SsafyProperties;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MeetingService {

    private final MeetingRepository meetingRepository;
    private final MeetingMemberRepository meetingMemberRepository;
    private final AccountRepository accountRepository;
    private final UserQueryService userQueryService;
    private final SsafyApiClient ssafyApiClient;
    private final SsafyProperties ssafyProperties;

    @Transactional
    public CreateResponse createMeeting(Long userId, CreateRequest request) {
        User user = userQueryService.getByIdOrThrow(userId);

        String newAccountNo = ssafyApiClient.createDemandDepositAccount(user.getUserKey(), ssafyProperties.defaultAccountTypeId());
        SsafyApiClient.DemandDepositAccountItem item = ssafyApiClient.inquireDemandDepositAccountList(user.getUserKey())
                .stream()
                .filter(a -> a.accountNo().equals(newAccountNo))
                .findFirst()
                .orElseThrow(() -> new BusinessException(ErrorCode.ACCOUNT_NOT_FOUND));
        Account meetingAccount = accountRepository.save(Account.create(
                user,
                item.accountNo(),
                item.bankCode(),
                item.bankName(),
                item.accountName(),
                item.accountBalance(),
                null,
                null,
                item.accountExpiryDate(),
                AccountType.MEETING
        ));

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
        return new CreateResponse(meeting.getMeetingId(), meeting.getInviteCode());
    }

    @Transactional
    public void patchMeeting(Long userId, Long meetingId, MeetingPatchRequest request) {
        Meeting meeting = getOwnedMeeting(userId, meetingId);
        Account meetingAccount = null;
        if (request.meetingAccountId() != null) {
            meetingAccount = getOwnedAccount(userId, request.meetingAccountId());
            validateMeetingAccountLink(meetingAccount.getAccountId(), meetingId);
        }
        meeting.patch(
                request.title(),
                request.description(),
                request.coverImg(),
                request.duesAmount(),
                request.duesDay(),
                request.lateInterestRate(),
                meetingAccount
        );
    }

    public DetailResponse getMeeting(Long userId, Long meetingId) {
        ensureActiveMember(userId, meetingId);
        Meeting meeting = meetingRepository.findByMeetingIdAndStatusNot(meetingId, "DELETED")
                .orElseThrow(() -> new BusinessException(ErrorCode.MEETING_NOT_FOUND));
        List<MemberSummary> members = meetingMemberRepository.findAllByMeetingMeetingIdAndStatusOrderByCreatedAtAsc(meetingId, "ACTIVE")
                .stream()
                .map(member -> new MemberSummary(
                        member.getMeetingMemberId(),
                        member.getUser().getUserId(),
                        member.getUser().getName(),
                        member.getUser().getProfileImg(),
                        member.getRole().name()
                ))
                .toList();
        String accountNo = meeting.getMeetingAccount() != null ? meeting.getMeetingAccount().getAccountNo() : null;
        return new DetailResponse(meeting.getTitle(), meeting.getInviteCode(), accountNo, members);
    }

    @Transactional
    public JoinResponse joinMeeting(Long userId, String inviteCode) {
        Meeting meeting = meetingRepository.findByInviteCodeAndStatus(inviteCode, "ACTIVE")
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_INVITE_CODE));

        Optional<MeetingMember> existing = meetingMemberRepository.findMembership(meeting.getMeetingId(), userId);
        if (existing.isPresent()) {
            if ("ACTIVE".equals(existing.get().getStatus())) {
                throw new BusinessException(ErrorCode.DUPLICATE_MEETING_MEMBER);
            }
            existing.get().rejoin(); // 재참여
            return new JoinResponse(meeting.getMeetingId());
        }

        User user = userQueryService.getByIdOrThrow(userId);
        meetingMemberRepository.save(MeetingMember.create(meeting, user, MeetingRole.MEMBER));
        return new JoinResponse(meeting.getMeetingId());
    }

    public List<MeetingSummary> getMyMeetings(Long userId, int memberLimit, String sortBy) {
        return meetingMemberRepository.findAllByUserUserIdAndStatusOrderByCreatedAtDesc(userId, "ACTIVE")
                .stream()
                .sorted(buildMeetingSummaryComparator(sortBy))
                .map(member -> toSummary(member, memberLimit))
                .toList();
    }

    @Transactional
    public void deleteMeeting(Long userId, Long meetingId) {
        Meeting meeting = getOwnedMeeting(userId, meetingId);
        meeting.delete();
    }

    public List<MemberSummary> getMembers(Long userId, Long meetingId) {
        ensureActiveMember(userId, meetingId);
        return meetingMemberRepository.findAllByMeetingMeetingIdAndStatusOrderByCreatedAtAsc(meetingId, "ACTIVE")
                .stream()
                .map(member -> new MemberSummary(
                        member.getMeetingMemberId(),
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

    @Transactional
    public void handleUserWithdraw(Long userId) {
        List<MeetingMember> memberships = meetingMemberRepository.findAllByUserUserIdAndStatusOrderByCreatedAtDesc(userId, "ACTIVE");
        for (MeetingMember membership : memberships) {
            if (membership.getRole() == MeetingRole.OWNER) {
                handleOwnerWithdraw(membership, userId);
            } else {
                membership.leave();
            }
        }
    }

    private void handleOwnerWithdraw(MeetingMember ownerMembership, Long ownerId) {
        Long meetingId = ownerMembership.getMeeting().getMeetingId();
        List<MeetingMember> activeMembers = meetingMemberRepository
                .findAllByMeetingMeetingIdAndStatusOrderByCreatedAtAsc(meetingId, "ACTIVE");

        MeetingMember nextOwner = activeMembers.stream()
                .filter(m -> !m.getUser().getUserId().equals(ownerId))
                .findFirst()
                .orElse(null);

        if (nextOwner != null) {
            nextOwner.changeRole(MeetingRole.OWNER);
        } else {
            ownerMembership.getMeeting().delete();
        }
        ownerMembership.leave();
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

    private Comparator<MeetingMember> buildMeetingSummaryComparator(String sortBy) {
        if (!"latestTransaction".equals(sortBy)) {
            return (left, right) -> 0;
        }

        return Comparator
                .comparing(
                        this::extractLastTransactionDate,
                        Comparator.nullsLast(Comparator.reverseOrder())
                )
                .thenComparing(MeetingMember::getCreatedAt, Comparator.reverseOrder());
    }

    private String extractLastTransactionDate(MeetingMember member) {
        Account meetingAccount = member.getMeeting().getMeetingAccount();
        if (meetingAccount == null) {
            return null;
        }

        String lastTransactionDate = meetingAccount.getLastTransactionDate();
        if (lastTransactionDate == null || lastTransactionDate.isBlank()) {
            return null;
        }

        return lastTransactionDate;
    }

    private MeetingSummary toSummary(MeetingMember member, int memberLimit) {
        Meeting meeting = member.getMeeting();
        List<MemberPreview> previews = meetingMemberRepository.findAllByMeetingMeetingIdAndStatusOrderByCreatedAtAsc(meeting.getMeetingId(), "ACTIVE")
                .stream()
                .limit(Math.max(memberLimit, 1))
                .map(meetingMember -> new MemberPreview(
                        meetingMember.getUser().getUserId(),
                        meetingMember.getUser().getName(),
                        meetingMember.getUser().getProfileImg()
                ))
                .toList();
        int totalMemberCount = meetingMemberRepository.findAllByMeetingMeetingIdAndStatusOrderByCreatedAtAsc(meeting.getMeetingId(), "ACTIVE").size();
        return new MeetingSummary(
                meeting.getMeetingId(),
                meeting.getTitle(),
                meeting.getMeetingAccount() != null ? meeting.getMeetingAccount().getAccountBalance() : 0L,
                previews,
                Math.max(totalMemberCount - previews.size(), 0),
                member.getRole().name(),
                meeting.getMeetingAccount() != null ? meeting.getMeetingAccount().getAccountNo() : null
        );
    }
}
