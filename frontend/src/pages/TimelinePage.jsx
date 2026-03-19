import React, { useEffect, useMemo, useState } from 'react';
import { Map, Plus, RefreshCw, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import PageShell from '../components/layout/PageShell';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import TimelineComposerModal from '../components/timeline/TimelineComposerModal';
import TimelinePostCard from '../components/timeline/TimelinePostCard';
import { useAuth } from '../auth/useAuth';
import { useMeetingQueryParam } from '../hooks/useMeetingQueryParam';
import {
    createTimelineComment,
    createTimelinePost,
    deleteTimelineComment,
    deleteTimelinePost,
    getTimelinePosts,
    updateTimelineComment,
    updateTimelinePost,
} from '../api/timeline';
import { formatMoney } from '../lib/formatters';
import { loadKakaoMapsSdk } from '../lib/kakaoMaps';
import {
    createTimelineFilterState,
    createTimelineFormState,
    normalizeTimelinePosts,
    parseHashtagInput,
    toTimelinePayload,
} from '../lib/timelineEntries';
import './TimelinePage.css';

function sortPosts(posts) {
    return [...posts].sort((left, right) => {
        const leftTime = new Date(left.postDate || left.createdAt || 0).getTime();
        const rightTime = new Date(right.postDate || right.createdAt || 0).getTime();
        return rightTime - leftTime;
    });
}

function buildNextParams(searchParams, filters, groupId) {
    const nextParams = new URLSearchParams(searchParams);

    if (groupId) {
        nextParams.set('groupId', String(groupId));
    }

    ['startDate', 'endDate', 'hashtags'].forEach((key) => nextParams.delete(key));

    if (filters.startDate) {
        nextParams.set('startDate', filters.startDate);
    }

    if (filters.endDate) {
        nextParams.set('endDate', filters.endDate);
    }

    if (filters.hashtagsText.trim()) {
        nextParams.set('hashtags', filters.hashtagsText.trim());
    }

    return nextParams;
}

const initialPlaceSearchState = {
    isOpen: false,
    keyword: '',
    results: [],
    isLoading: false,
    errorMessage: '',
};

const TimelinePage = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const {
        meetings,
        isLoading: isMeetingLoading,
        errorMessage: meetingErrorMessage,
        searchParams,
        selectedMeeting,
        selectedMeetingId,
        setSearchParams,
        setSelectedMeetingId,
    } = useMeetingQueryParam('groupId');
    const [posts, setPosts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const [noticeMessage, setNoticeMessage] = useState('');
    const [filters, setFilters] = useState(() => createTimelineFilterState(new URLSearchParams()));
    const [isComposerOpen, setIsComposerOpen] = useState(false);
    const [editingPost, setEditingPost] = useState(null);
    const [formState, setFormState] = useState(() => createTimelineFormState());
    const [expandedPostIds, setExpandedPostIds] = useState({});
    const [commentDrafts, setCommentDrafts] = useState({});
    const [editingComment, setEditingComment] = useState(null);
    const [placeSearch, setPlaceSearch] = useState(initialPlaceSearchState);

    useEffect(() => {
        setFilters(createTimelineFilterState(searchParams));
    }, [searchParams]);

    useEffect(() => {
        if (!noticeMessage) {
            return undefined;
        }

        const timeoutId = window.setTimeout(() => setNoticeMessage(''), 2500);
        return () => window.clearTimeout(timeoutId);
    }, [noticeMessage]);

    const activeHashtags = useMemo(
        () => parseHashtagInput(searchParams.get('hashtags') || ''),
        [searchParams],
    );

    const imagePreviewUrls = useMemo(
        () => formState.images.map((file) => URL.createObjectURL(file)),
        [formState.images],
    );

    useEffect(
        () => () => {
            imagePreviewUrls.forEach((url) => URL.revokeObjectURL(url));
        },
        [imagePreviewUrls],
    );

    const loadPosts = async () => {
        if (!selectedMeetingId) {
            setPosts([]);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        setErrorMessage('');

        try {
            const response = await getTimelinePosts(selectedMeetingId, {
                startDate: searchParams.get('startDate') || undefined,
                endDate: searchParams.get('endDate') || undefined,
                hashtag: activeHashtags,
            });
            setPosts(sortPosts(normalizeTimelinePosts(response)));
        } catch (error) {
            setErrorMessage(error.message || '타임라인을 불러오지 못했습니다.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadPosts();
    }, [selectedMeetingId, searchParams.toString()]);

    const stats = useMemo(() => ({
        totalPosts: posts.length,
        geotaggedPosts: posts.filter((post) => post.location).length,
        totalSpentAmount: posts.reduce((sum, post) => sum + Number(post.spentAmount || 0), 0),
    }), [posts]);

    const mapQueryString = useMemo(
        () => buildNextParams(searchParams, filters, selectedMeetingId).toString(),
        [filters, searchParams, selectedMeetingId],
    );

    const openComposer = (post = null) => {
        setEditingPost(post);
        setFormState(createTimelineFormState(post));
        setPlaceSearch(initialPlaceSearchState);
        setIsComposerOpen(true);
    };

    const closeComposer = () => {
        setEditingPost(null);
        setFormState(createTimelineFormState());
        setPlaceSearch(initialPlaceSearchState);
        setIsComposerOpen(false);
    };

    const handleFieldChange = (field, value) => {
        setFormState((prev) => ({ ...prev, [field]: value }));
    };

    const handleFilterChange = (field, value) => {
        setFilters((prev) => ({ ...prev, [field]: value }));
    };

    const handleApplyFilters = () => {
        setSearchParams(buildNextParams(searchParams, filters, selectedMeetingId), { replace: true });
    };

    const handleResetFilters = () => {
        const nextFilters = createTimelineFilterState(new URLSearchParams());
        setFilters(nextFilters);
        setSearchParams(buildNextParams(searchParams, nextFilters, selectedMeetingId), { replace: true });
    };

    const handleImageChange = (event) => {
        setFormState((prev) => ({
            ...prev,
            images: Array.from(event.target.files || []).slice(0, 10),
        }));
    };

    const handleSubmitPost = async (event) => {
        event.preventDefault();

        if (!selectedMeetingId) {
            window.alert('먼저 모임을 선택해 주세요.');
            return;
        }

        try {
            const payload = toTimelinePayload(formState);
            if (editingPost?.postId) {
                await updateTimelinePost(selectedMeetingId, editingPost.postId, payload);
                setNoticeMessage('게시글을 수정했습니다.');
            } else {
                await createTimelinePost(selectedMeetingId, payload);
                setNoticeMessage('게시글을 등록했습니다.');
            }
            closeComposer();
            await loadPosts();
        } catch (error) {
            window.alert(error.message || '게시글을 저장하지 못했습니다.');
        }
    };

    const handleDeletePost = async (postId) => {
        if (!selectedMeetingId || !window.confirm('게시글을 삭제하시겠습니까?')) {
            return;
        }

        try {
            await deleteTimelinePost(selectedMeetingId, postId);
            setNoticeMessage('게시글을 삭제했습니다.');
            await loadPosts();
        } catch (error) {
            window.alert(error.message || '게시글을 삭제하지 못했습니다.');
        }
    };

    const handleCommentDraftChange = (postId, value) => {
        setCommentDrafts((prev) => ({ ...prev, [postId]: value }));
    };

    const handleCommentSubmit = async (postId) => {
        const content = commentDrafts[postId]?.trim();
        if (!selectedMeetingId || !content) {
            return;
        }

        try {
            await createTimelineComment(selectedMeetingId, postId, { content });
            setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
            setExpandedPostIds((prev) => ({ ...prev, [postId]: true }));
            await loadPosts();
        } catch (error) {
            window.alert(error.message || '댓글을 등록하지 못했습니다.');
        }
    };

    const handleCommentSave = async () => {
        if (!selectedMeetingId || !editingComment?.commentId) {
            return;
        }

        try {
            await updateTimelineComment(
                selectedMeetingId,
                editingComment.postId,
                editingComment.commentId,
                { content: editingComment.content.trim() },
            );
            setEditingComment(null);
            await loadPosts();
        } catch (error) {
            window.alert(error.message || '댓글을 수정하지 못했습니다.');
        }
    };

    const handleCommentDelete = async (postId, commentId) => {
        if (!selectedMeetingId || !window.confirm('댓글을 삭제하시겠습니까?')) {
            return;
        }

        try {
            await deleteTimelineComment(selectedMeetingId, postId, commentId);
            await loadPosts();
        } catch (error) {
            window.alert(error.message || '댓글을 삭제하지 못했습니다.');
        }
    };

    const handlePlaceSearch = async () => {
        const keyword = placeSearch.keyword.trim();
        if (!keyword) {
            setPlaceSearch((prev) => ({ ...prev, errorMessage: '검색어를 입력해 주세요.' }));
            return;
        }

        setPlaceSearch((prev) => ({ ...prev, isLoading: true, errorMessage: '' }));

        try {
            const kakao = await loadKakaoMapsSdk();
            const places = new kakao.maps.services.Places();
            const results = await new Promise((resolve, reject) => {
                places.keywordSearch(keyword, (data, status) => {
                    if (status === kakao.maps.services.Status.OK) {
                        resolve(data);
                        return;
                    }
                    if (status === kakao.maps.services.Status.ZERO_RESULT) {
                        resolve([]);
                        return;
                    }
                    reject(new Error('장소를 검색하지 못했습니다.'));
                });
            });

            setPlaceSearch((prev) => ({
                ...prev,
                isLoading: false,
                results,
                errorMessage: results.length === 0 ? '검색 결과가 없습니다.' : '',
            }));
        } catch (error) {
            setPlaceSearch((prev) => ({
                ...prev,
                isLoading: false,
                errorMessage: error.message || '장소를 검색하지 못했습니다.',
            }));
        }
    };

    const actions = (
        <>
            <NotificationDropdown />
            <GroupContextMenu groupId={selectedMeetingId} groupName={selectedMeeting?.title || ''} />
        </>
    );

    return (
        <PageShell
            title={selectedMeeting?.title ? `${selectedMeeting.title} 타임라인` : '타임라인'}
            backTo={selectedMeetingId ? `/groups/${selectedMeetingId}` : '/groups'}
            actions={actions}
        >
            <div className="timeline-integration">
                {meetingErrorMessage && <div className="integration-error">{meetingErrorMessage}</div>}
                {noticeMessage && <div className="integration-note">{noticeMessage}</div>}

                <Card className="integration-card">
                    <div className="integration-card__header">
                        <div>
                            <h2 className="integration-card__title">타임라인 연동 상태</h2>
                            <p className="integration-card__description">
                                모임별 실제 게시글과 댓글을 백엔드 데이터로 표시합니다.
                            </p>
                        </div>
                        <span className="integration-badge">{selectedMeeting?.title || '모임 선택'}</span>
                    </div>

                    <div className="integration-stats">
                        <div className="integration-stat">
                            <span className="integration-stat__label">게시글 수</span>
                            <strong className="integration-stat__value">{stats.totalPosts}개</strong>
                        </div>
                        <div className="integration-stat">
                            <span className="integration-stat__label">지도 표시 가능</span>
                            <strong className="integration-stat__value">{stats.geotaggedPosts}개</strong>
                        </div>
                        <div className="integration-stat">
                            <span className="integration-stat__label">총 사용 금액</span>
                            <strong className="integration-stat__value">{formatMoney(stats.totalSpentAmount)}</strong>
                        </div>
                    </div>
                </Card>

                <Card className="integration-card">
                    <div className="integration-card__header">
                        <div>
                            <h2 className="integration-card__title">모임 및 필터</h2>
                            <p className="integration-card__description">
                                `groupId` 쿼리를 기준으로 조회하고, 날짜와 해시태그로 필터링합니다.
                            </p>
                        </div>
                    </div>

                    <div className="timeline-integration__toolbar">
                        <label className="integration-field timeline-integration__meeting-field">
                            <span className="timeline-integration__label">모임 선택</span>
                            <select
                                value={selectedMeetingId || ''}
                                onChange={(event) => setSelectedMeetingId(event.target.value)}
                                disabled={isMeetingLoading}
                            >
                                <option value="">모임을 선택해 주세요</option>
                                {meetings.map((meeting) => (
                                    <option key={meeting.meetingId} value={meeting.meetingId}>
                                        {meeting.title}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="integration-field">
                            <span className="timeline-integration__label">시작 날짜</span>
                            <input
                                type="date"
                                value={filters.startDate}
                                onChange={(event) => handleFilterChange('startDate', event.currentTarget.value)}
                            />
                        </label>

                        <label className="integration-field">
                            <span className="timeline-integration__label">종료 날짜</span>
                            <input
                                type="date"
                                value={filters.endDate}
                                onChange={(event) => handleFilterChange('endDate', event.currentTarget.value)}
                            />
                        </label>

                        <label className="integration-field timeline-integration__hashtag-field">
                            <span className="timeline-integration__label">해시태그</span>
                            <input
                                type="text"
                                placeholder="#여행 #카페"
                                value={filters.hashtagsText}
                                onChange={(event) => handleFilterChange('hashtagsText', event.currentTarget.value)}
                            />
                        </label>
                    </div>

                    <div className="integration-actions">
                        <Button type="button" onClick={handleApplyFilters}>
                            <Search size={16} />
                            조회
                        </Button>
                        <Button type="button" variant="outline" onClick={handleResetFilters}>
                            <RefreshCw size={16} />
                            초기화
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => navigate(`/timeline/map?${mapQueryString}`)}
                            disabled={!selectedMeetingId}
                        >
                            <Map size={16} />
                            지도 보기
                        </Button>
                        <Button type="button" onClick={() => openComposer()} disabled={!selectedMeetingId}>
                            <Plus size={16} />
                            게시글 작성
                        </Button>
                    </div>

                    {activeHashtags.length > 0 && (
                        <div className="integration-tag-list">
                            {activeHashtags.map((tag) => (
                                <span key={tag} className="integration-chip integration-chip--muted">
                                    {tag}
                                </span>
                            ))}
                        </div>
                    )}
                </Card>

                {isLoading && <div className="integration-note">타임라인을 불러오는 중입니다.</div>}
                {!isLoading && errorMessage && <div className="integration-error">{errorMessage}</div>}

                {!isLoading && !errorMessage && posts.length === 0 && (
                    <Card className="integration-card">
                        <div className="integration-empty">
                            조건에 맞는 게시글이 없습니다. 새 게시글을 등록해 보세요.
                        </div>
                    </Card>
                )}

                {!isLoading && !errorMessage && posts.length > 0 && (
                    <div className="integration-stack">
                        {posts.map((post) => (
                            <TimelinePostCard
                                key={post.postId}
                                post={post}
                                currentUserId={user?.userId}
                                showMapButton={Boolean(selectedMeetingId)}
                                isCommentOpen={Boolean(expandedPostIds[post.postId])}
                                commentDraft={commentDrafts[post.postId] || ''}
                                editingComment={editingComment}
                                onEdit={openComposer}
                                onDelete={handleDeletePost}
                                onMapClick={() => navigate(`/timeline/map?${mapQueryString}`)}
                                onToggleComments={(postId) =>
                                    setExpandedPostIds((prev) => ({ ...prev, [postId]: !prev[postId] }))
                                }
                                onCommentDraftChange={handleCommentDraftChange}
                                onCommentSubmit={handleCommentSubmit}
                                onCommentEditStart={(postId, comment) =>
                                    setEditingComment({
                                        postId,
                                        commentId: comment.commentId,
                                        content: comment.content,
                                    })
                                }
                                onEditingCommentChange={(content) =>
                                    setEditingComment((prev) => ({ ...prev, content }))
                                }
                                onCommentSave={handleCommentSave}
                                onCommentCancel={() => setEditingComment(null)}
                                onCommentDelete={handleCommentDelete}
                            />
                        ))}
                    </div>
                )}

                <TimelineComposerModal
                    isOpen={isComposerOpen}
                    editingPost={editingPost}
                    formState={formState}
                    imagePreviewUrls={imagePreviewUrls}
                    placeSearch={placeSearch}
                    onClose={closeComposer}
                    onSubmit={handleSubmitPost}
                    onFieldChange={handleFieldChange}
                    onImageChange={handleImageChange}
                    onPlaceSearchOpen={() =>
                        setPlaceSearch((prev) => ({ ...prev, isOpen: true, errorMessage: '' }))
                    }
                    onPlaceSearchKeywordChange={(keyword) =>
                        setPlaceSearch((prev) => ({ ...prev, keyword }))
                    }
                    onPlaceSearch={handlePlaceSearch}
                    onPlaceSelect={(place) => {
                        setFormState((prev) => ({
                            ...prev,
                            roadAddress: place.road_address_name || place.address_name || '',
                            address: place.address_name || '',
                            latitude: place.y ? String(place.y) : '',
                            longitude: place.x ? String(place.x) : '',
                        }));
                        setPlaceSearch(initialPlaceSearchState);
                    }}
                    onPlaceSearchClose={() => setPlaceSearch(initialPlaceSearchState)}
                />
            </div>
        </PageShell>
    );
};

export default TimelinePage;
