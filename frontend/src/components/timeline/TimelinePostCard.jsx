import React from 'react';
import { CalendarDays, MapPin, MessageSquare, Pencil, Trash2 } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import { formatDateTime, formatMoney, formatRelativeTime } from '../../lib/formatters';

const TimelinePostCard = ({
    post,
    currentUserId,
    showMapButton,
    isCommentOpen,
    commentDraft,
    editingComment,
    onEdit,
    onDelete,
    onMapClick,
    onToggleComments,
    onCommentDraftChange,
    onCommentSubmit,
    onCommentEditStart,
    onEditingCommentChange,
    onCommentSave,
    onCommentCancel,
    onCommentDelete,
}) => {
    const isOwnPost = Number(post.authorId) === Number(currentUserId);

    return (
        <Card className="integration-card timeline-integration__post-card">
            <div className="integration-card__header">
                <div className="timeline-integration__post-heading">
                    <div className="integration-inline">
                        <span className="integration-badge">{post.date}</span>
                        {post.status && (
                            <span className="integration-chip integration-chip--muted">
                                {post.status}
                            </span>
                        )}
                    </div>
                    <h2 className="integration-card__title">{post.title}</h2>
                    <p className="integration-card__description">
                        {post.authorName} · {formatRelativeTime(post.createdAt)}
                    </p>
                </div>

                {isOwnPost && (
                    <div className="timeline-integration__post-actions">
                        <button type="button" onClick={() => onEdit(post)}>
                            <Pencil size={16} />
                        </button>
                        <button type="button" onClick={() => onDelete(post.postId)}>
                            <Trash2 size={16} />
                        </button>
                    </div>
                )}
            </div>

            {post.images.length > 0 && (
                <div className="integration-image-grid">
                    {post.images.map((imageUrl) => (
                        <img
                            key={imageUrl}
                            className="integration-image-thumb"
                            src={imageUrl}
                            alt={post.title}
                        />
                    ))}
                </div>
            )}

            <div className="integration-list">
                <div className="integration-list-item">
                    <div className="integration-list-item__content">
                        <strong className="integration-list-item__title">일정</strong>
                        <span className="integration-list-item__meta">
                            <CalendarDays size={14} />
                            {`${post.date} ${post.time}`}
                        </span>
                    </div>
                    <strong className="integration-list-item__value">
                        {post.spentAmount == null ? '금액 없음' : formatMoney(post.spentAmount)}
                    </strong>
                </div>

                <div className="integration-list-item">
                    <div className="integration-list-item__content">
                        <strong className="integration-list-item__title">장소</strong>
                        <span className="integration-list-item__meta">
                            {post.displayAddress || '주소 정보 없음'}
                        </span>
                    </div>
                    {showMapButton && post.location && (
                        <Button type="button" variant="ghost" size="sm" onClick={() => onMapClick(post)}>
                            <MapPin size={14} />
                            지도
                        </Button>
                    )}
                </div>
            </div>

            {post.content && <p className="timeline-integration__post-content">{post.content}</p>}

            {post.hashtags.length > 0 && (
                <div className="integration-tag-list">
                    {post.hashtags.map((tag) => (
                        <span key={`${post.postId}-${tag}`} className="integration-chip">
                            {tag}
                        </span>
                    ))}
                </div>
            )}

            <div className="integration-divider" />

            <div className="timeline-integration__comment-header">
                <button
                    type="button"
                    className="timeline-integration__comment-toggle"
                    onClick={() => onToggleComments(post.postId)}
                >
                    <MessageSquare size={16} />
                    댓글 {post.comments.length}개
                </button>
            </div>

            {isCommentOpen && (
                <div className="integration-comment-box">
                    {post.comments.length === 0 && (
                        <div className="integration-empty">아직 댓글이 없습니다.</div>
                    )}

                    {post.comments.map((comment) => {
                        const isOwnComment = Number(comment.userId) === Number(currentUserId);
                        const isEditing =
                            editingComment?.commentId === comment.commentId
                            && editingComment?.postId === post.postId;

                        return (
                            <div
                                key={comment.commentId || `${comment.userId}-${comment.createdAt}`}
                                className="timeline-integration__comment-item"
                            >
                                <div className="integration-list-item__content">
                                    <strong className="integration-list-item__title">{comment.authorName}</strong>
                                    <span className="integration-list-item__meta">
                                        {formatDateTime(comment.createdAt)}
                                    </span>
                                </div>

                                {isEditing ? (
                                    <div className="timeline-integration__comment-edit">
                                        <textarea
                                            value={editingComment.content}
                                            onChange={(event) => onEditingCommentChange(event.currentTarget.value)}
                                        />
                                        <div className="integration-button-row">
                                            <Button type="button" size="sm" onClick={onCommentSave}>
                                                저장
                                            </Button>
                                            <Button type="button" variant="ghost" size="sm" onClick={onCommentCancel}>
                                                취소
                                            </Button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="timeline-integration__comment-body">
                                        <p>{comment.content}</p>
                                        {isOwnComment && (
                                            <div className="timeline-integration__comment-actions">
                                                <button
                                                    type="button"
                                                    onClick={() => onCommentEditStart(post.postId, comment)}
                                                >
                                                    수정
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => onCommentDelete(post.postId, comment.commentId)}
                                                >
                                                    삭제
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}

                    <div className="timeline-integration__comment-form">
                        <textarea
                            placeholder="댓글을 입력해 주세요."
                            value={commentDraft}
                            onChange={(event) => onCommentDraftChange(post.postId, event.currentTarget.value)}
                        />
                        <Button type="button" size="sm" onClick={() => onCommentSubmit(post.postId)}>
                            댓글 등록
                        </Button>
                    </div>
                </div>
            )}
        </Card>
    );
};

export default TimelinePostCard;
