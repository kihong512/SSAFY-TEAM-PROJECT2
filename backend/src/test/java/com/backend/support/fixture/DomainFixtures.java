package com.backend.support.fixture;

import com.backend.domain.account.entity.Account;
import com.backend.domain.account.entity.AccountTransaction;
import com.backend.domain.autotransfer.entity.AutoTransfer;
import com.backend.domain.card.entity.CardPayment;
import com.backend.domain.card.entity.CardProduct;
import com.backend.domain.card.entity.UserCard;
import com.backend.domain.fee.entity.FeeEvent;
import com.backend.domain.fee.entity.FeeType;
import com.backend.domain.fee.entity.MemberFee;
import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.meeting.entity.MeetingMember;
import com.backend.domain.meeting.entity.MeetingRole;
import com.backend.domain.notification.entity.Notification;
import com.backend.domain.timeline.entity.PostStatus;
import com.backend.domain.timeline.entity.TimelinePost;
import com.backend.domain.user.entity.User;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;

public final class DomainFixtures {

    private static final LocalDateTime DEFAULT_TIME = LocalDateTime.of(2026, 3, 16, 12, 0);

    private DomainFixtures() {
    }

    public static User user(Long userId) {
        User user = User.create("user-key-" + userId, "user" + userId + "@test.com", "사용자" + userId, null, "google", "provider-" + userId);
        ReflectionTestUtils.setField(user, "userId", userId);
        ReflectionTestUtils.setField(user, "createdAt", DEFAULT_TIME);
        return user;
    }

    public static Account account(Long accountId, User user) {
        Account account = Account.create(user, "11112222333344" + String.format("%02d", accountId), "004", "국민은행", "테스트 계좌", 1_000_000L, 500_000L, "20991231");
        ReflectionTestUtils.setField(account, "accountId", accountId);
        account.updateBalance(300_000L);
        touch(account);
        return account;
    }

    public static Account verifiedAccount(Long accountId, User user) {
        Account account = account(accountId, user);
        account.verify();
        return account;
    }

    public static Meeting meeting(Long meetingId, Account meetingAccount) {
        Meeting meeting = Meeting.create("테스트 모임 " + meetingId, "설명", null, 30_000L, 15, 3.5, meetingAccount);
        ReflectionTestUtils.setField(meeting, "meetingId", meetingId);
        touch(meeting);
        return meeting;
    }

    public static MeetingMember meetingMember(Long meetingMemberId, Meeting meeting, User user, MeetingRole role) {
        MeetingMember member = MeetingMember.create(meeting, user, role);
        ReflectionTestUtils.setField(member, "meetingMemberId", meetingMemberId);
        touch(member);
        return member;
    }

    public static CardProduct cardProduct(Long cardProductId) {
        CardProduct cardProduct = CardProduct.create("CARD-" + cardProductId, "001", "SSAFY 카드", "테스트 카드", "설명", 0L, 0L);
        ReflectionTestUtils.setField(cardProduct, "cardProductId", cardProductId);
        touch(cardProduct);
        return cardProduct;
    }

    public static UserCard userCard(Long cardId, User user, CardProduct cardProduct, String withdrawalAccountNo) {
        UserCard userCard = UserCard.create(cardProduct, user, "123412341234" + String.format("%04d", cardId), "123", "20991231", withdrawalAccountNo, "메인 카드", 1);
        ReflectionTestUtils.setField(userCard, "cardId", cardId);
        touch(userCard);
        return userCard;
    }

    public static CardPayment cardPayment(Long paymentId, UserCard userCard, Account account, Meeting meeting, String transactionUniqueNo) {
        CardPayment payment = CardPayment.create(
                userCard,
                account,
                meeting,
                transactionUniqueNo,
                "20260316",
                "120000",
                12_000L,
                "MERCHANT-1",
                "테스트 상점",
                "CATEGORY-1",
                "카페"
        );
        ReflectionTestUtils.setField(payment, "cardPaymentId", paymentId);
        touch(payment);
        return payment;
    }

    public static FeeEvent feeEvent(Long feeEventId, Meeting meeting, FeeType feeType) {
        FeeEvent feeEvent = FeeEvent.create(meeting, feeType, 20_000L, "정산 요청");
        ReflectionTestUtils.setField(feeEvent, "feeEventId", feeEventId);
        touch(feeEvent);
        return feeEvent;
    }

    public static MemberFee memberFee(Long memberFeeId, FeeEvent feeEvent, MeetingMember member, Long amount) {
        MemberFee memberFee = MemberFee.create(feeEvent, member, amount, LocalDate.now().minusDays(1));
        ReflectionTestUtils.setField(memberFee, "memberFeeId", memberFeeId);
        touch(memberFee);
        return memberFee;
    }

    public static TimelinePost draftPost(Long postId, Meeting meeting, User author) {
        TimelinePost post = TimelinePost.createDraft(meeting, author, "TX-" + postId, DEFAULT_TIME, 15_000L, "서울 강남구");
        ReflectionTestUtils.setField(post, "postId", postId);
        touch(post);
        return post;
    }

    public static TimelinePost publishedPost(Long postId, Meeting meeting, User author) {
        TimelinePost post = TimelinePost.createPublished(
                meeting,
                author,
                "발행된 게시물",
                "본문",
                DEFAULT_TIME,
                "서울 강남구",
                15_000L,
                37.5,
                127.0,
                "서울 강남구 테헤란로",
                Set.of("#회식", "#추억")
        );
        ReflectionTestUtils.setField(post, "postId", postId);
        ReflectionTestUtils.setField(post, "status", PostStatus.PUBLISHED);
        touch(post);
        return post;
    }

    public static Notification notification(Long notificationId, User user) {
        Notification notification = Notification.create(user, "PHOTO_REQUEST", "사진 업로드 요청", "사진을 등록해주세요.", "/meeting/1/payment/TX-1");
        ReflectionTestUtils.setField(notification, "notificationId", notificationId);
        touch(notification);
        return notification;
    }

    public static AutoTransfer autoTransfer(Long autoTransferId, User user, Meeting meeting) {
        AutoTransfer autoTransfer = AutoTransfer.create(user, meeting, 20, 50_000L, "004", "국민은행", "999900001111", "123400001111");
        ReflectionTestUtils.setField(autoTransfer, "autoTransferId", autoTransferId);
        touch(autoTransfer);
        return autoTransfer;
    }

    public static AccountTransaction accountTransaction(Long transactionId, Account account, String transactionUniqueNo, String transactionType, Long amount) {
        AccountTransaction transaction = AccountTransaction.create(
                account,
                transactionUniqueNo,
                "20260316",
                "120000",
                transactionType,
                "1".equals(transactionType) ? "입금" : "출금",
                "9988776655443322",
                amount,
                300_000L,
                "테스트 요약",
                "카페",
                "테스트 상점"
        );
        ReflectionTestUtils.setField(transaction, "accountTransactionId", transactionId);
        touch(transaction);
        return transaction;
    }

    private static void touch(Object entity) {
        ReflectionTestUtils.setField(entity, "createdAt", DEFAULT_TIME);
        ReflectionTestUtils.setField(entity, "updatedAt", DEFAULT_TIME);
    }
}
