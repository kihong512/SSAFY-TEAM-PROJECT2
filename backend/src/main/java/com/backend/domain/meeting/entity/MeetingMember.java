package com.backend.domain.meeting.entity;

import com.backend.domain.user.entity.User;
import com.backend.global.entity.BaseTimeEntity;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "meeting_member")
public class MeetingMember extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long meetingMemberId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "meeting_id", nullable = false)
    private Meeting meeting;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MeetingRole role; // OWNER, MEMBER

    private LocalDateTime joinedAt;

    @Column(nullable = false, length = 20)
    private String status; // ACTIVE, LEFT

    @Builder
    private MeetingMember(Meeting meeting, User user, MeetingRole role) {
        this.meeting = meeting;
        this.user = user;
        this.role = role;
        this.joinedAt = LocalDateTime.now();
        this.status = "ACTIVE";
    }

    public static MeetingMember create(Meeting meeting, User user, MeetingRole role) {
        return MeetingMember.builder()
                .meeting(meeting)
                .user(user)
                .role(role)
                .build();
    }

    public void leave() {
        this.status = "LEFT";
    }

    public void rejoin() {
        this.status = "ACTIVE";
        this.role = MeetingRole.MEMBER;
        this.joinedAt = LocalDateTime.now();
    }

    public void changeRole(MeetingRole role) {
        this.role = role;
    }
}
