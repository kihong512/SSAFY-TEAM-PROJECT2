package com.backend.domain;

import com.backend.domain.account.entity.Account;
import com.backend.domain.account.entity.AccountType;
import com.backend.domain.autotransfer.entity.AutoTransfer;
import com.backend.domain.card.entity.CardPayment;
import com.backend.domain.card.entity.CardProduct;
import com.backend.domain.card.entity.UserCard;
import com.backend.domain.fee.entity.FeeEvent;
import com.backend.domain.fee.entity.FeeStatus;
import com.backend.domain.fee.entity.FeeType;
import com.backend.domain.fee.entity.MemberFee;
import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.meeting.entity.MeetingMember;
import com.backend.domain.meeting.entity.MeetingRole;
import com.backend.domain.timeline.entity.TimelineComment;
import com.backend.domain.timeline.entity.TimelinePost;
import com.backend.domain.user.entity.User;
import com.backend.global.exception.BusinessException;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class DomainEntityTests {

    @Test
    void 모임_삭제시_상태가_deleted로_변경된다() {
        User user = createUser();
        Account account = Account.create(user, "1111222233334444", "004", "국민은행", "모임통장", 1_000_000L, 1_000_000L, 1_000_000L, "20991231", AccountType.MEETING);
        Meeting meeting = Meeting.create("테스트 모임", "설명", null, 30000L, 15, 0.0, account);

        meeting.delete();

        assertThat(meeting.getStatus()).isEqualTo("DELETED");
        assertThat(meeting.getMeetingAccount()).isNull();
    }

    @Test
    void 회비는_processing후_paid로_전이된다() {
        User user = createUser();
        Meeting meeting = Meeting.create("정산 모임", "설명", null, 30000L, 15, 0.0, null);
        MeetingMember member = MeetingMember.create(meeting, user, MeetingRole.MEMBER);
        FeeEvent feeEvent = FeeEvent.create(meeting, FeeType.EQUAL, 10000L, "점심", LocalDate.now());
        MemberFee memberFee = MemberFee.create(feeEvent, member, 10000L, LocalDate.now());

        memberFee.markAsProcessing();
        memberFee.markAsPaid("TX-1");

        assertThat(memberFee.getStatus()).isEqualTo(FeeStatus.PAID);
        assertThat(memberFee.getTransactionUniqueNo()).isEqualTo("TX-1");
    }

    @Test
    void 드래프트_게시물에는_댓글을_달수없다() {
        User user = createUser();
        Meeting meeting = Meeting.create("타임라인", "설명", null, 0L, 1, 0.0, null);
        TimelinePost draft = TimelinePost.createDraft(meeting, user, "TX-1", LocalDateTime.now(), 10000L, "서울");

        assertThatThrownBy(() -> TimelineComment.create(draft, user, "댓글"))
                .isInstanceOf(BusinessException.class);
    }

    @Test
    void 드래프트_게시물은_publish로_발행된다() {
        User user = createUser();
        Meeting meeting = Meeting.create("타임라인", "설명", null, 0L, 1, 0.0, null);
        TimelinePost draft = TimelinePost.createDraft(meeting, user, "TX-1", LocalDateTime.now(), 10000L, "서울");

        draft.publish(
                "결제 후기",
                "맛있게 먹었습니다.",
                LocalDateTime.of(2026, 3, 16, 12, 30),
                "서울 강남구",
                10000L,
                37.5,
                127.0,
                "서울 강남구 테헤란로",
                java.util.Set.of("#점심", "#회식")
        );

        assertThat(draft.getStatus().name()).isEqualTo("PUBLISHED");
        assertThat(draft.getTitle()).isEqualTo("결제 후기");
        assertThat(draft.getHashtags()).containsExactlyInAnyOrder("#점심", "#회식");
    }

    @Test
    void 카드결제는_취소상태로_변경된다() {
        User user = createUser();
        CardProduct product = CardProduct.create("CARD", "001", "SSAFY 카드", "체크카드", "설명", 0L, 0L);
        UserCard userCard = UserCard.create(product, user, "1234123412341234", "123", "20991231", "1111222233334444", "메인", 1);
        CardPayment payment = CardPayment.create(userCard, null, null, "PAY-1", "20260101", "120000", 10000L, "MID", "상점", "CAT", "카페");

        payment.cancel();

        assertThat(payment.getStatus()).isEqualTo("CANCELED");
    }

    @Test
    void 자동이체는_비활성화되고_다음실행일을_계산한다() {
        User user = createUser();
        AutoTransfer autoTransfer = AutoTransfer.create(user, null, 20, 50000L, "004", "국민은행", "999900001111", "123400001111");

        autoTransfer.deactivate();

        assertThat(autoTransfer.getStatus()).isEqualTo("INACTIVE");
        assertThat(autoTransfer.calculateNextTransferDate(LocalDate.of(2026, 3, 16))).isEqualTo(LocalDate.of(2026, 3, 20));
    }

    private User createUser() {
        return User.create("user-key", "user@test.com", "테스터", null, "google", "provider-id");
    }
}
