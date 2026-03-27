import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    MapPin,
    MessageSquare,
    Pencil,
    Trash2,
    X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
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
import { generateAiContent } from '../api/ai';
import { formatMoney } from '../lib/formatters';
import { normalizeTimelinePosts, toTimelinePayload } from '../lib/timelineEntries';
import {
    filterTimelineEntries,
    sortTimelineEntriesReverseChronologically,
    toTimelineCardItems,
} from '../lib/timelineUiModel';
import { loadKakaoMapsSdk } from '../lib/kakaoMaps';
import cameraSvg from '../assets/camera.svg';
import plusSvg from '../assets/plus.svg';
import pencilSvg from '../assets/pencil.svg';
import timelineBlue from '../assets/timeline_blue.png';
import timelinePink from '../assets/timeline_pink.png';
import './TimelinePage.css';

const urlToFile = async (url) => {
    try {
        const response = await fetch(url, { credentials: 'include' });
        const blob = await response.blob();
        const filename = url.substring(url.lastIndexOf('/') + 1) || 'image.jpg';
        return new File([blob], filename, { type: blob.type });
    } catch (error) {
        console.error('Failed to convert URL to file:', url, error);
        return null;
    }
};

function padNumber(value) {
    return String(value).padStart(2, '0');
}

function formatDateInput(date) {
    return `${date.getFullYear()}-${padNumber(date.getMonth() + 1)}-${padNumber(date.getDate())}`;
}

function formatTimeInput(date) {
    return `${padNumber(date.getHours())}:${padNumber(date.getMinutes())}`;
}

function parseQueryDate(value) {
    if (!value) {
        return null;
    }

    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? null : date;
}

function createEditorState(item = null) {
    const now = new Date();

    return {
        title: item?.title || '',
        roadAddress: item?.roadAddress || item?.rawAddress || '',
        address: item?.rawAddress || item?.address || '',
        displayAddress: item?.displayAddress || item?.address || '',
        date: item?.dateInput || formatDateInput(now),
        time: item?.timeInput || formatTimeInput(now),
        content: item?.description || '',
        spentAmount: item?.spentAmount == null ? '' : String(Math.abs(item.spentAmount)),
        latitude: item?.location?.lat == null ? '' : String(item.location.lat),
        longitude: item?.location?.lng == null ? '' : String(item.location.lng),
        hashtagsText: Array.isArray(item?.hashtags) ? item.hashtags.join(', ') : '',
        images: Array.isArray(item?.images) ? item.images : [],
        existingImages: [],
    };
}

function buildTimelineMapQuery(searchParams, meetingId) {
    const nextParams = new URLSearchParams(searchParams);

    if (meetingId) {
        nextParams.set('groupId', String(meetingId));
    }

    return nextParams.toString();
}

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

    const [timelineData, setTimelineData] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const [isGroupDropdownOpen, setIsGroupDropdownOpen] = useState(false);
    const [isKakaoReady, setIsKakaoReady] = useState(false);
    const [isAiLoading, setIsAiLoading] = useState(false);
    const [isImgModalOpen, setIsImgModalOpen] = useState(false);
    const [modalImages, setModalImages] = useState([]);
    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const [isCalendarOpen, setIsCalendarOpen] = useState(false);
    const [calendarView, setCalendarView] = useState('days');
    const [startDate, setStartDate] = useState(null);
    const [endDate, setEndDate] = useState(null);
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [isEditorOpen, setIsEditorOpen] = useState(false);
    const [editorMode, setEditorMode] = useState('create');
    const [editingPost, setEditingPost] = useState(null);
    const [editorState, setEditorState] = useState(() => createEditorState());
    const [placeSearchTarget, setPlaceSearchTarget] = useState('create');
    const [isPlaceSearchOpen, setIsPlaceSearchOpen] = useState(false);
    const [placeKeyword, setPlaceKeyword] = useState('');
    const [placeResults, setPlaceResults] = useState([]);
    const [openComments, setOpenComments] = useState({});
    const [commentText, setCommentText] = useState({});
    const [editingComment, setEditingComment] = useState(null);
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const [postToDelete, setPostToDelete] = useState(null);
    const [expandedAddressId, setExpandedAddressId] = useState(null);
    const [expandedDescriptions, setExpandedDescriptions] = useState({});
    const [draggedIndex, setDraggedIndex] = useState(null);
    const [dragOverIndex, setDragOverIndex] = useState(null);
    const [highlightedPostId, setHighlightedPostId] = useState(null);
    const modalScrollRef = useRef(null);
    const groupPickerRef = useRef(null);
    const imageInputRef = useRef(null);
    const timelineItemRefs = useRef({});
    const linkedPostHighlightTimeoutRef = useRef(null);

    const selectedGroup = selectedMeeting?.title || '모임을 선택해 주세요';
    const focusedTransactionUniqueNo = searchParams.get('transactionUniqueNo') || '';

    useEffect(() => {
        let isMounted = true;

        loadKakaoMapsSdk()
            .then(() => {
                if (isMounted) {
                    setIsKakaoReady(true);
                }
            })
            .catch((error) => {
                console.error('카카오 지도 SDK를 불러오지 못했습니다.', error);
            });

        return () => {
            isMounted = false;
        };
    }, []);

    useEffect(() => {
        const nextStartDate = parseQueryDate(searchParams.get('startDate'));
        const nextEndDate = parseQueryDate(searchParams.get('endDate'));
        const nextCurrentMonth = nextStartDate || nextEndDate || new Date();

        setStartDate(nextStartDate);
        setEndDate(nextEndDate);
        setCurrentMonth(new Date(nextCurrentMonth.getFullYear(), nextCurrentMonth.getMonth()));
    }, [searchParams]);

    useEffect(() => {
        let isMounted = true;

        async function loadPosts() {
            if (!selectedMeetingId) {
                if (isMounted) {
                    setTimelineData([]);
                    setIsLoading(false);
                    setErrorMessage('');
                }
                return;
            }

            setIsLoading(true);
            setErrorMessage('');

            try {
                const response = await getTimelinePosts(selectedMeetingId);
                if (!isMounted) {
                    return;
                }

                const normalizedPosts = normalizeTimelinePosts(response);
                setTimelineData(
                    sortTimelineEntriesReverseChronologically(
                        toTimelineCardItems(normalizedPosts, { formatMoney }).map((item) => ({
                            ...item,
                            imageIcon: cameraSvg,
                        })),
                    ),
                );
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error.message || '타임라인을 불러오지 못했습니다.');
                    setTimelineData([]);
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        loadPosts();

        return () => {
            isMounted = false;
        };
    }, [selectedMeetingId]);

    const previewImageUrls = useMemo(
        () => editorState.images.map((item) => {
            if (typeof item === 'string') return item;
            return URL.createObjectURL(item);
        }),
        [editorState.images],
    );

    useEffect(
        () => () => {
            previewImageUrls.forEach((url) => {
                if (url.startsWith('blob:')) {
                    URL.revokeObjectURL(url);
                }
            });
        },
        [previewImageUrls],
    );

    const filteredData = useMemo(() => {
        return sortTimelineEntriesReverseChronologically(
            filterTimelineEntries(timelineData, {
                startDate: startDate ? formatDateInput(startDate) : '',
                endDate: endDate ? formatDateInput(endDate) : '',
            }),
        );
    }, [endDate, startDate, timelineData]);

    useEffect(() => {
        return () => {
            if (linkedPostHighlightTimeoutRef.current) {
                window.clearTimeout(linkedPostHighlightTimeoutRef.current);
            }
        };
    }, []);

    useEffect(() => {
        if (!selectedMeetingId || !focusedTransactionUniqueNo || isLoading || errorMessage) {
            return;
        }

        const matchedPost = filteredData.find(
            (item) => item.transactionUniqueNo === focusedTransactionUniqueNo,
        );

        if (!matchedPost?.postId) {
            return;
        }

        const targetElement = timelineItemRefs.current[matchedPost.postId];
        if (!targetElement) {
            return;
        }

        targetElement.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
        });

        setHighlightedPostId(matchedPost.postId);

        if (linkedPostHighlightTimeoutRef.current) {
            window.clearTimeout(linkedPostHighlightTimeoutRef.current);
        }

        linkedPostHighlightTimeoutRef.current = window.setTimeout(() => {
            setHighlightedPostId((currentPostId) =>
                currentPostId === matchedPost.postId ? null : currentPostId,
            );
        }, 2600);

        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete('transactionUniqueNo');
        setSearchParams(nextParams, { replace: true });
    }, [
        errorMessage,
        filteredData,
        focusedTransactionUniqueNo,
        isLoading,
        searchParams,
        selectedMeetingId,
        setSearchParams,
    ]);

    useEffect(() => {
        if (!isImgModalOpen) {
            document.body.style.overflow = 'auto';
            return undefined;
        }

        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = 'auto';
        };
    }, [isImgModalOpen]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (groupPickerRef.current && !groupPickerRef.current.contains(event.target)) {
                setIsGroupDropdownOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        const handleKeyDown = (event) => {
            if (!isImgModalOpen) {
                return;
            }

            if (event.key === 'ArrowRight') {
                setActiveImageIndex((prev) => Math.min(prev + 1, modalImages.length - 1));
            }

            if (event.key === 'ArrowLeft') {
                setActiveImageIndex((prev) => Math.max(prev - 1, 0));
            }

            if (event.key === 'Escape') {
                setIsImgModalOpen(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isImgModalOpen, modalImages.length]);

    useEffect(() => {
        if (!isImgModalOpen || !modalScrollRef.current) {
            return;
        }

        const itemWidth = modalScrollRef.current.clientWidth;
        modalScrollRef.current.scrollLeft = activeImageIndex * itemWidth;
    }, [activeImageIndex, isImgModalOpen]);

    const canManagePost = (item) =>
        item.authorId === user?.userId || selectedMeeting?.role === 'OWNER';

    const canManageComment = (comment) => comment.userId === user?.userId;

    const openImgModal = (images, index) => {
        setModalImages(images);
        setActiveImageIndex(index);
        setIsImgModalOpen(true);
    };

    const closeImgModal = () => {
        setIsImgModalOpen(false);
    };

    const handleImgModalScroll = () => {
        if (!modalScrollRef.current) {
            return;
        }

        const scrollLeft = modalScrollRef.current.scrollLeft;
        const itemWidth = modalScrollRef.current.clientWidth;
        const nextIndex = Math.round(scrollLeft / itemWidth);
        setActiveImageIndex(nextIndex);
    };

    const handlePrevImage = (event) => {
        event?.stopPropagation();
        if (!modalScrollRef.current) {
            return;
        }

        const nextIndex = Math.max(activeImageIndex - 1, 0);
        const itemWidth = modalScrollRef.current.clientWidth;
        modalScrollRef.current.scrollTo({
            left: nextIndex * itemWidth,
            behavior: 'smooth',
        });
    };

    const handleNextImage = (event) => {
        event?.stopPropagation();
        if (!modalScrollRef.current) {
            return;
        }

        const nextIndex = Math.min(activeImageIndex + 1, modalImages.length - 1);
        const itemWidth = modalScrollRef.current.clientWidth;
        modalScrollRef.current.scrollTo({
            left: nextIndex * itemWidth,
            behavior: 'smooth',
        });
    };

    const handleDateClick = (date) => {
        if (!startDate || (startDate && endDate)) {
            setStartDate(date);
            setEndDate(null);
            return;
        }

        if (date < startDate) {
            setEndDate(startDate);
            setStartDate(date);
            return;
        }

        setEndDate(date);
    };

    const isSelectedDate = (date) => {
        if (startDate && date.getTime() === startDate.getTime()) {
            return 'selected start';
        }

        if (endDate && date.getTime() === endDate.getTime()) {
            return 'selected end';
        }

        if (startDate && endDate && date > startDate && date < endDate) {
            return 'in-range';
        }

        return '';
    };

    const resetFilter = () => {
        setStartDate(null);
        setEndDate(null);

        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete('startDate');
        nextParams.delete('endDate');
        if (selectedMeetingId) {
            nextParams.set('groupId', String(selectedMeetingId));
        }
        setSearchParams(nextParams, { replace: true });
    };

    const daysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

    const switchView = () => {
        if (calendarView === 'days') {
            setCalendarView('months');
            return;
        }

        if (calendarView === 'months') {
            setCalendarView('years');
            return;
        }

        setCalendarView('days');
    };

    const handleMonthSelect = (monthIndex) => {
        setCurrentMonth(new Date(currentMonth.getFullYear(), monthIndex));
        setCalendarView('days');
    };

    const handleYearSelect = (year) => {
        setCurrentMonth(new Date(year, currentMonth.getMonth()));
        setCalendarView('months');
    };

    const renderCalendar = () => {
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth();

        if (calendarView === 'days') {
            const totalDays = daysInMonth(year, month);
            const startDay = firstDayOfMonth(year, month);
            const days = [];

            for (let index = 0; index < startDay; index += 1) {
                days.push(<div key={`empty-${index}`} className="calendar-day empty" />);
            }

            for (let day = 1; day <= totalDays; day += 1) {
                const date = new Date(year, month, day);
                days.push(
                    <div
                        key={day}
                        className={`calendar-day ${isSelectedDate(date)}`}
                        onClick={() => handleDateClick(date)}
                    >
                        {day}
                    </div>,
                );
            }

            return days;
        }

        if (calendarView === 'months') {
            const months = [
                '1월',
                '2월',
                '3월',
                '4월',
                '5월',
                '6월',
                '7월',
                '8월',
                '9월',
                '10월',
                '11월',
                '12월',
            ];

            return months.map((monthLabel, index) => (
                <div
                    key={monthLabel}
                    className={`calendar-month-item ${index === month ? 'active' : ''}`}
                    onClick={() => handleMonthSelect(index)}
                >
                    {monthLabel}
                </div>
            ));
        }

        const currentYear = new Date().getFullYear();
        const years = [];
        for (let yearValue = currentYear - 5; yearValue <= currentYear + 5; yearValue += 1) {
            years.push(
                <div
                    key={yearValue}
                    className={`calendar-year-item ${yearValue === year ? 'active' : ''}`}
                    onClick={() => handleYearSelect(yearValue)}
                >
                    {yearValue}
                </div>,
            );
        }

        return years;
    };

    const renderCalendarHeader = () => {
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth();

        if (calendarView === 'years') {
            return '년도 선택';
        }

        if (calendarView === 'months') {
            return `${year}년`;
        }

        return `${year}년 ${month + 1}월`;
    };

    const handlePrev = () => {
        if (calendarView === 'days') {
            setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
            return;
        }

        if (calendarView === 'months') {
            setCurrentMonth(new Date(currentMonth.getFullYear() - 1, currentMonth.getMonth()));
        }
    };

    const handleNext = () => {
        if (calendarView === 'days') {
            setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
            return;
        }

        if (calendarView === 'months') {
            setCurrentMonth(new Date(currentMonth.getFullYear() + 1, currentMonth.getMonth()));
        }
    };

    const applyDateFilters = () => {
        const nextParams = new URLSearchParams(searchParams);

        if (selectedMeetingId) {
            nextParams.set('groupId', String(selectedMeetingId));
        }

        if (startDate) {
            nextParams.set('startDate', formatDateInput(startDate));
        } else {
            nextParams.delete('startDate');
        }

        if (endDate) {
            nextParams.set('endDate', formatDateInput(endDate));
        } else {
            nextParams.delete('endDate');
        }

        setSearchParams(nextParams, { replace: true });
        setIsCalendarOpen(false);
    };

    const openCreateModal = () => {
        setEditorMode('create');
        setEditingPost(null);
        setEditorState(createEditorState());
        setPlaceResults([]);
        setPlaceKeyword('');
        setIsEditorOpen(true);
    };

    const openEditModal = (event, item) => {
        event.stopPropagation();
        setEditorMode('edit');
        setEditingPost(item);
        setEditorState(createEditorState(item));
        setPlaceResults([]);
        setPlaceKeyword('');
        setIsEditorOpen(true);
    };

    const closeEditor = () => {
        setEditorMode('create');
        setEditingPost(null);
        setEditorState(createEditorState());
        setPlaceResults([]);
        setPlaceKeyword('');
        setIsEditorOpen(false);
    };

    const handleEditorFieldChange = (field, value) => {
        setEditorState((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const handleImageChange = (event) => {
        const selectedFiles = Array.from(event.target.files || []);
        setEditorState((prev) => {
            const currentTotal = prev.images.length;
            const availableSlots = 10 - currentTotal;
            const nextImages = [...prev.images, ...selectedFiles.slice(0, availableSlots)];
            return {
                ...prev,
                images: nextImages,
            };
        });
        event.target.value = '';
    };

    const handleDragStart = (e, index) => {
        e.dataTransfer.setData('imageIndex', index.toString());
        setTimeout(() => setDraggedIndex(index), 0);
    };

    const handleDragEnd = () => {
        setDraggedIndex(null);
        setDragOverIndex(null);
    };

    const handleDrop = (e, dropIndex) => {
        e.preventDefault();
        setDraggedIndex(null);
        setDragOverIndex(null);
        
        const dragIndexStr = e.dataTransfer.getData('imageIndex');
        if (!dragIndexStr) return;
        
        const dragIndex = parseInt(dragIndexStr, 10);
        if (dragIndex === dropIndex || isNaN(dragIndex)) return;

        setEditorState((prev) => {
            const newImages = [...prev.images];
            const [draggedItem] = newImages.splice(dragIndex, 1);
            newImages.splice(dropIndex, 0, draggedItem);
            return {
                ...prev,
                images: newImages,
            };
        });
    };

    const handleDragOver = (e, index) => {
        e.preventDefault();
        if (dragOverIndex !== index) {
            setDragOverIndex(index);
        }
    };

    const handleDragLeave = (e, index) => {
        if (dragOverIndex === index) {
            setDragOverIndex(null);
        }
    };

    const handleQuickImageUpload = (event, item) => {
        event.stopPropagation();
        const input = document.createElement('input');
        input.type = 'file';
        input.multiple = true;
        input.accept = 'image/*';
        input.onchange = async (e) => {
            const files = Array.from(e.target.files);
            if (files.length === 0) return;
            if (item.images.length + files.length > 10) {
                window.alert('사진은 최대 10장까지 등록할 수 있습니다.');
                return;
            }

            const formState = createEditorState(item);
            const processedImages = await Promise.all(
                formState.images.map(async (img) => {
                    if (typeof img === 'string') return await urlToFile(img);
                    return img;
                })
            );
            const validExistingFiles = processedImages.filter(Boolean);

            formState.images = [...validExistingFiles, ...files];
            formState.existingImages = [];

            const payload = toTimelinePayload(formState);

            try {
                await updateTimelinePost(selectedMeetingId, item.postId, payload);
                await reloadTimeline();
            } catch (error) {
                window.alert(error.message || '사진을 추가하지 못했습니다.');
            }
        };
        input.click();
    };

    const removeImage = (index) => {
        setEditorState((prev) => ({
            ...prev,
            images: prev.images.filter((_, imageIndex) => imageIndex !== index),
        }));
    };

    const handleAiGenerate = async () => {
        if (editorState.images.length === 0) return;
        setIsAiLoading(true);
        try {
            const result = await generateAiContent(editorState.images);
            setEditorState((prev) => ({
                ...prev,
                content: result.content,
                hashtagsText: result.hashtags.join(', '),
            }));
        } catch (e) {
            console.error('AI 글 생성 실패', e);
        } finally {
            setIsAiLoading(false);
        }
    };

    const reloadTimeline = async () => {
        if (!selectedMeetingId) {
            return;
        }

        const response = await getTimelinePosts(selectedMeetingId);
        const normalizedPosts = normalizeTimelinePosts(response);
        setTimelineData(
            sortTimelineEntriesReverseChronologically(
                toTimelineCardItems(normalizedPosts, { formatMoney }).map((item) => ({
                    ...item,
                    imageIcon: cameraSvg,
                })),
            ),
        );
    };

    const handleSubmitEditor = async () => {
        if (!selectedMeetingId) {
            window.alert('먼저 모임을 선택해 주세요.');
            return;
        }

        if (!editorState.title.trim()) {
            window.alert('제목을 입력해 주세요.');
            return;
        }

        if (!editorState.roadAddress.trim()) {
            window.alert('장소를 먼저 선택해 주세요.');
            return;
        }

        let payloadFormState = editorState;

        if (editorMode === 'edit') {
            const processedImages = await Promise.all(
                editorState.images.map(async (item) => {
                    if (typeof item === 'string') {
                        return await urlToFile(item);
                    }
                    return item;
                })
            );
            const validImages = processedImages.filter(Boolean);

            if (validImages.length === 0) {
                payloadFormState = {
                    ...editorState,
                    images: [new File([], 'empty.txt', { type: 'text/plain' })],
                    existingImages: [],
                };
            } else {
                payloadFormState = {
                    ...editorState,
                    images: validImages,
                    existingImages: [],
                };
            }
        }

        const payload = toTimelinePayload(payloadFormState);

        try {
            if (editorMode === 'edit' && editingPost?.postId) {
                await updateTimelinePost(selectedMeetingId, editingPost.postId, payload);
            } else {
                await createTimelinePost(selectedMeetingId, payload);
            }

            closeEditor();
            await reloadTimeline();
        } catch (error) {
            window.alert(error.message || '게시글을 저장하지 못했습니다.');
        }
    };

    const confirmDeletePost = async () => {
        if (!selectedMeetingId || !postToDelete) {
            return;
        }

        try {
            await deleteTimelinePost(selectedMeetingId, postToDelete);
            setPostToDelete(null);
            await reloadTimeline();
        } catch (error) {
            window.alert(error.message || '게시글을 삭제하지 못했습니다.');
        }
    };

    const toggleComments = (id) => {
        setOpenComments((prev) => ({
            ...prev,
            [id]: !prev[id],
        }));
    };

    const handleCommentChange = (id, text) => {
        setCommentText((prev) => ({
            ...prev,
            [id]: text,
        }));
    };

    const submitComment = async (id) => {
        const content = commentText[id]?.trim();
        if (!selectedMeetingId || !content) {
            return;
        }

        try {
            await createTimelineComment(selectedMeetingId, id, { content });
            setCommentText((prev) => ({
                ...prev,
                [id]: '',
            }));
            setOpenComments((prev) => ({
                ...prev,
                [id]: true,
            }));
            await reloadTimeline();
        } catch (error) {
            window.alert(error.message || '댓글을 등록하지 못했습니다.');
        }
    };

    const handleDeleteComment = (timelineId, commentId) => {
        setDeleteConfirm({ timelineId, commentId });
    };

    const performDeleteComment = async () => {
        if (!selectedMeetingId || !deleteConfirm) {
            return;
        }

        try {
            await deleteTimelineComment(
                selectedMeetingId,
                deleteConfirm.timelineId,
                deleteConfirm.commentId,
            );
            setDeleteConfirm(null);
            await reloadTimeline();
        } catch (error) {
            window.alert(error.message || '댓글을 삭제하지 못했습니다.');
        }
    };

    const handleStartEditComment = (timelineId, commentId, text) => {
        setEditingComment({ timelineId, commentId, text });
    };

    const handleUpdateComment = async () => {
        if (!selectedMeetingId || !editingComment?.text?.trim()) {
            return;
        }

        try {
            await updateTimelineComment(
                selectedMeetingId,
                editingComment.timelineId,
                editingComment.commentId,
                { content: editingComment.text.trim() },
            );
            setEditingComment(null);
            await reloadTimeline();
        } catch (error) {
            window.alert(error.message || '댓글을 수정하지 못했습니다.');
        }
    };

    const handleAddressSearch = (target) => {
        setPlaceSearchTarget(target);
        setPlaceKeyword('');
        setPlaceResults([]);
        setIsPlaceSearchOpen(true);
    };

    const searchPlaces = (keyword) => {
        if (!keyword.trim()) {
            return;
        }

        if (!isKakaoReady && !(window.kakao && window.kakao.maps)) {
            window.alert('지도를 아직 불러오는 중입니다. 잠시 후 다시 시도해 주세요.');
            return;
        }

        const executeSearch = () => {
            try {
                if (!window.kakao?.maps?.services) {
                    throw new Error('카카오 장소 검색 서비스를 찾지 못했습니다.');
                }

                const placeService = new window.kakao.maps.services.Places();
                placeService.keywordSearch(keyword, (data, status) => {
                    if (status === window.kakao.maps.services.Status.OK) {
                        setPlaceResults(data);
                        return;
                    }

                    if (status === window.kakao.maps.services.Status.ZERO_RESULT) {
                        setPlaceResults([]);
                        window.alert('검색 결과가 없습니다.');
                        return;
                    }

                    window.alert('장소를 검색하지 못했습니다. 잠시 후 다시 시도해 주세요.');
                });
            } catch (error) {
                console.error('카카오 장소 검색 중 오류가 발생했습니다.', error);
                window.alert('장소 검색 기능을 준비하지 못했습니다. 새로고침 후 다시 시도해 주세요.');
            }
        };

        if (window.kakao?.maps?.services) {
            executeSearch();
            return;
        }

        window.kakao?.maps?.load(executeSearch);
    };

    const selectPlace = (place) => {
        const roadAddress = place.road_address_name || place.address_name || '';
        const address = place.address_name || roadAddress;
        const displayAddress = `${place.place_name} (${roadAddress})`;

        setEditorState((prev) => ({
            ...prev,
            roadAddress,
            address,
            displayAddress,
            latitude: place.y ? String(place.y) : '',
            longitude: place.x ? String(place.x) : '',
        }));

        if (placeSearchTarget === 'create' || placeSearchTarget === 'edit') {
            setIsPlaceSearchOpen(false);
        }
    };

    const toggleAddressExpand = (event, id) => {
        event.stopPropagation();
        setExpandedAddressId((prev) => (prev === id ? null : id));
    };

    const renderEmptyState = (message, actionLabel, actionHandler) => (
        <div className="no-filter-results">
            <p>{message}</p>
            {actionLabel && actionHandler && (
                <button className="reset-filter-btn" onClick={actionHandler}>
                    {actionLabel}
                </button>
            )}
        </div>
    );

    const displayImagesCount = editorState.images.length;
    const timelineMapQuery = buildTimelineMapQuery(searchParams, selectedMeetingId);

    return (
        <div className="timeline-page">
            <header className="detail-header desktop-only-flex">
                <div className="header-actions">
                    <NotificationDropdown />
                    <GroupContextMenu
                        groupId={selectedMeetingId}
                        groupName={selectedGroup}
                    />
                </div>
            </header>

            <header className="timeline-header">
                <div className="timeline-header-top">
                    <div className="timeline-header-left">
                        <div className="title-group">
                            <div className="timeline-group-selector" ref={groupPickerRef}>
                                <h1
                                    className="header-title clickable"
                                    onClick={() => setIsGroupDropdownOpen((prev) => !prev)}
                                >
                                    <span className="header-title-text">{selectedGroup}</span>
                                    <ChevronDown
                                        size={24}
                                        className={`chevron-down-icon ${isGroupDropdownOpen ? 'rotate' : ''}`}
                                    />
                                </h1>
                                {isGroupDropdownOpen && (
                                    <div className="timeline-dropdown-menu">
                                        {meetings.map((meeting) => (
                                            <div
                                                key={meeting.meetingId || meeting.id}
                                                className={`timeline-dropdown-item ${Number(meeting.meetingId || meeting.id) === Number(selectedMeetingId) ? 'active' : ''
                                                    }`}
                                                onClick={() => {
                                                    setSelectedMeetingId(meeting.meetingId || meeting.id);
                                                    setIsGroupDropdownOpen(false);
                                                }}
                                            >
                                                {meeting.title}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <button
                                className="header-calendar-btn"
                                title="날짜 필터"
                                onClick={() => {
                                    setCalendarView('days');
                                    setIsCalendarOpen(true);
                                }}
                            >
                                <svg
                                    viewBox="0 0 24 24"
                                    className="header-calendar-svg"
                                    xmlns="http://www.w3.org/2000/svg"
                                >
                                    <path d="M19 4H5C3.89 4 3 4.9 3 6V20C3 21.1 3.89 22 5 22H19C20.1 22 21 21.1 21 20V6C21 4.9 20.1 4 19 4ZM19 20H5V10H19V20ZM19 8H5V6H19V8ZM7 12H9V14H7V12ZM11 12H13V14H11V12ZM15 12H17V14H15V12ZM7 16H9V18H7V16ZM11 16H13V18H11V16ZM15 16H17V18H15V16Z" />
                                </svg>
                            </button>
                            <button className="timeline-edit-btn desktop-only-flex" onClick={openCreateModal}>
                                <img src={pencilSvg} alt="게시글 작성" className="pencil-icon" />
                            </button>
                            <button
                                className="header-map-btn"
                                type="button"
                                onClick={() => navigate(`/timeline/map?${timelineMapQuery}`, {
                                    state: { backPath: location.pathname + location.search, backLabel: '타임라인' }
                                })}
                            >
                                <MapPin size={18} />
                                <span>지도</span>
                            </button>
                        </div>
                    </div>

                    <div className="header-actions mobile-only-flex">
                        <button
                            className="icon-btn-sm timeline-map-mobile-btn"
                            onClick={() => navigate(`/timeline/map?${timelineMapQuery}`, {
                                state: { backPath: location.pathname + location.search, backLabel: '타임라인' }
                            })}
                        >
                            <MapPin size={18} />
                        </button>
                        <button className="icon-btn-sm" onClick={openCreateModal}>
                            <img
                                src={pencilSvg}
                                alt="게시글 작성"
                                className="pencil-icon"
                                style={{ width: '1.2rem', height: '1.2rem' }}
                            />
                        </button>
                        <NotificationDropdown />
                        <GroupContextMenu
                            groupId={selectedMeetingId}
                            groupName={selectedGroup}
                        />
                    </div>
                </div>
            </header>

            <div className="timeline-content">
                <div className="timeline-list">
                    {isMeetingLoading && renderEmptyState('모임 목록을 불러오는 중입니다.')}
                    {!isMeetingLoading && meetingErrorMessage &&
                        renderEmptyState(meetingErrorMessage)}
                    {!isMeetingLoading && !meetingErrorMessage && !selectedMeetingId &&
                        renderEmptyState('선택된 모임이 없습니다. 먼저 모임을 선택해 주세요.')}
                    {!isMeetingLoading && !meetingErrorMessage && selectedMeetingId && isLoading &&
                        renderEmptyState('타임라인을 불러오는 중입니다.')}
                    {!isMeetingLoading && !meetingErrorMessage && selectedMeetingId && !isLoading && errorMessage &&
                        renderEmptyState(errorMessage)}
                    {!isMeetingLoading &&
                        !meetingErrorMessage &&
                        selectedMeetingId &&
                        !isLoading &&
                        !errorMessage &&
                        filteredData.length === 0 &&
                        renderEmptyState(
                            '선택한 기간에 해당하는 타임라인이 없습니다.',
                            '게시글 작성하기',
                            openCreateModal,
                        )}

                    {!isMeetingLoading &&
                        !meetingErrorMessage &&
                        selectedMeetingId &&
                        !isLoading &&
                        !errorMessage &&
                        filteredData.length > 0 &&
                        filteredData.map((item, index, array) => {
                            const isNewDate = index === 0 || item.date !== array[index - 1].date;

                            return (
                                <React.Fragment key={item.id}>
                                    {isNewDate && (
                                        <div className="timeline-summary">
                                            <img src={timelineBlue} alt="" className="summary-deco-left" />
                                            <div className="summary-date-row">
                                                <p className="summary-date">{item.date}</p>
                                            </div>
                                            <img src={timelinePink} alt="" className="summary-deco-right" />
                                        </div>
                                    )}

                                    <div
                                        className={`timeline-item${highlightedPostId === item.postId ? ' timeline-item-linked' : ''}`}
                                        ref={(element) => {
                                            if (element) {
                                                timelineItemRefs.current[item.postId] = element;
                                                return;
                                            }
                                            delete timelineItemRefs.current[item.postId];
                                        }}
                                    >
                                        <div className="timeline-line-container">
                                            <div className="timeline-dot-wrapper">
                                                <div className="timeline-dot" />
                                            </div>
                                            {index !== filteredData.length - 1 ? (
                                                <div className="timeline-line" />
                                            ) : (
                                                <div className="timeline-line flex-rest" />
                                            )}
                                        </div>

                                        <div className="timeline-card">
                                            <div className="timeline-card-header">
                                                <h3 className="info-title">{item.title}</h3>
                                                {canManagePost(item) && (
                                                    <div className="card-top-actions">
                                                        <button
                                                            type="button"
                                                            className="edit-post-container"
                                                            title="게시글 수정"
                                                            onClick={(event) => openEditModal(event, item)}
                                                        >
                                                            <Pencil size={17} className="pencil-icon-lucide" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="delete-post-container"
                                                            title="게시글 삭제"
                                                            onClick={() => setPostToDelete(item.postId)}
                                                        >
                                                            <Trash2 size={17} className="trash-icon" />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="timeline-card-image-area">
                                                {item.images.length > 0 ? (
                                                    <div className="timeline-image-scroll">
                                                        <div className="timeline-image-wrapper first-image">
                                                            <img
                                                                src={item.images[0]}
                                                                alt="타임라인 대표 사진"
                                                                className="timeline-gallery-img main-image"
                                                                onClick={() => openImgModal(item.images, 0)}
                                                            />
                                                            {item.images.length > 1 && (
                                                                <div className="image-count-badge">
                                                                    +{item.images.length - 1}
                                                                </div>
                                                            )}
                                                        </div>

                                                        {item.images.slice(1).map((imageUrl, imageIndex) => (
                                                            <div
                                                                key={`${item.id}-${imageUrl}`}
                                                                className="timeline-image-wrapper desktop-only-flex"
                                                            >
                                                                <img
                                                                    src={imageUrl}
                                                                    alt={`타임라인 사진 ${imageIndex + 2}`}
                                                                    className="timeline-gallery-img"
                                                                    onClick={() => openImgModal(item.images, imageIndex + 1)}
                                                                />
                                                            </div>
                                                        ))}

                                                        {item.images.length < 10 && (
                                                            <button
                                                                type="button"
                                                                className="timeline-add-photo-btn"
                                                                onClick={(e) => handleQuickImageUpload(e, item)}
                                                            >
                                                                <img src={plusSvg} alt="" className="add-photo-icon" />
                                                                <span className="add-photo-text">사진 추가하기</span>
                                                            </button>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="timeline-card-placeholder" onClick={(e) => handleQuickImageUpload(e, item)}>
                                                        <img src={item.imageIcon} alt="" className="image-icon" />
                                                        <p className="image-text">{item.imageText}</p>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="timeline-card-info">
                                                <div className="info-main">
                                                    <div className="info-left">
                                                        <div className="info-text-group">
                                                            <div className="address-wrapper">
                                                                <p
                                                                    className={`info-meta ${expandedAddressId === item.id ? 'expanded' : ''}`}
                                                                    onClick={(event) => toggleAddressExpand(event, item.id)}
                                                                >
                                                                    {item.time} · {item.address}
                                                                </p>
                                                                {item.location && (
                                                                    <button
                                                                        className="address-map-btn"
                                                                        onClick={(event) => {
                                                                            event.stopPropagation();
                                                                            navigate(`/timeline/map?${timelineMapQuery}`, {
                                                                                state: {
                                                                                    backLabel: '타임라인',
                                                                                    backPath: '/timeline',
                                                                                    targetId: item.id,
                                                                                    location: item.location,
                                                                                },
                                                                            });
                                                                        }}
                                                                        title="지도로 보기"
                                                                    >
                                                                        <MapPin size={14} />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="info-right">
                                                        {item.amount && <span className="info-amount">{item.amount}</span>}
                                                    </div>
                                                </div>

                                                {item.description && (() => {
                                                    const maxLength = 300;
                                                    const isLong = item.description.length > maxLength;
                                                    const isExpanded = expandedDescriptions[item.id];
                                                    const displayText =
                                                        isLong && !isExpanded
                                                            ? item.description.slice(0, maxLength)
                                                            : item.description;

                                                    return (
                                                        <p
                                                            className={`info-description${isLong ? ' truncatable' : ''}`}
                                                            onClick={() => {
                                                                if (!isLong) {
                                                                    return;
                                                                }

                                                                setExpandedDescriptions((prev) => ({
                                                                    ...prev,
                                                                    [item.id]: !prev[item.id],
                                                                }));
                                                            }}
                                                        >
                                                            {displayText}
                                                            {isLong && !isExpanded && (
                                                                <span className="desc-toggle">... 더보기</span>
                                                            )}
                                                            {isLong && isExpanded && (
                                                                <span className="desc-toggle"> 접기</span>
                                                            )}
                                                        </p>
                                                    );
                                                })()}

                                                <div className="timeline-card-actions">
                                                    <button
                                                        type="button"
                                                        className="comment-container"
                                                        title="댓글"
                                                        onClick={() => toggleComments(item.id)}
                                                    >
                                                        <MessageSquare size={20} className="comment-icon-lucide" />
                                                        {item.comments.length > 0 && (
                                                            <span className="comment-count">+{item.comments.length}</span>
                                                        )}
                                                    </button>
                                                </div>
                                            </div>

                                            <div className={`timeline-comments-section ${openComments[item.id] ? 'open' : ''}`}>
                                                <div className="comments-list">
                                                    {item.comments.length > 0 ? (
                                                        item.comments.map((comment) => (
                                                            <div key={comment.id} className="comment-item">
                                                                <div className="comment-header">
                                                                    <div className="comment-meta-left">
                                                                        <span className="comment-author">{comment.author}</span>
                                                                        <span className="comment-time">
                                                                            {[comment.date, comment.time].filter(Boolean).join(' ')}
                                                                        </span>
                                                                    </div>

                                                                    {canManageComment(comment) && (
                                                                        <div className="comment-actions">
                                                                            <button
                                                                                className="comment-action-btn"
                                                                                onClick={() =>
                                                                                    handleStartEditComment(
                                                                                        item.id,
                                                                                        comment.id,
                                                                                        comment.text,
                                                                                    )
                                                                                }
                                                                            >
                                                                                수정
                                                                            </button>
                                                                            <button
                                                                                className="comment-action-btn delete"
                                                                                onClick={() => handleDeleteComment(item.id, comment.id)}
                                                                            >
                                                                                삭제
                                                                            </button>
                                                                        </div>
                                                                    )}
                                                                </div>

                                                                {editingComment?.commentId === comment.id ? (
                                                                    <div className="comment-edit-area">
                                                                        <input
                                                                            type="text"
                                                                            value={editingComment.text}
                                                                            onChange={(event) =>
                                                                                setEditingComment((prev) => ({
                                                                                    ...prev,
                                                                                    text: event.target.value,
                                                                                }))
                                                                            }
                                                                            onKeyDown={(event) => {
                                                                                if (event.key === 'Enter') {
                                                                                    handleUpdateComment();
                                                                                }
                                                                            }}
                                                                            autoFocus
                                                                        />
                                                                        <div className="comment-edit-buttons">
                                                                            <button className="comment-edit-save" onClick={handleUpdateComment}>
                                                                                저장
                                                                            </button>
                                                                            <button
                                                                                className="comment-edit-cancel"
                                                                                onClick={() => setEditingComment(null)}
                                                                            >
                                                                                취소
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                ) : (
                                                                    <p className="comment-text">{comment.text}</p>
                                                                )}
                                                            </div>
                                                        ))
                                                    ) : (
                                                        <p className="no-comments">아직 댓글이 없습니다.</p>
                                                    )}
                                                </div>

                                                <div className="comment-input-area">
                                                    <input
                                                        type="text"
                                                        placeholder="댓글을 남겨보세요."
                                                        value={commentText[item.id] || ''}
                                                        onChange={(event) =>
                                                            handleCommentChange(item.id, event.target.value)
                                                        }
                                                        onKeyDown={(event) => {
                                                            if (event.key === 'Enter') {
                                                                submitComment(item.id);
                                                            }
                                                        }}
                                                    />
                                                    <button
                                                        className="comment-submit-btn"
                                                        onClick={() => submitComment(item.id)}
                                                    >
                                                        등록
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </React.Fragment>
                            );
                        })}
                </div>
            </div>

            {isCalendarOpen && (
                <div className="calendar-modal-overlay" onClick={() => setIsCalendarOpen(false)}>
                    <div className="calendar-modal-content" onClick={(event) => event.stopPropagation()}>
                        <div className="calendar-modal-header">
                            <button className="nav-month-btn" onClick={handlePrev}>
                                <ChevronLeft size={20} />
                            </button>
                            <h2 className="calendar-current-month clickable" onClick={switchView}>
                                {renderCalendarHeader()}
                            </h2>
                            <button className="nav-month-btn" onClick={handleNext}>
                                <ChevronRight size={20} />
                            </button>
                        </div>

                        {calendarView === 'days' && (
                            <div className="calendar-weekdays">
                                {['일', '월', '화', '수', '목', '금', '토'].map((day) => (
                                    <div key={day} className="weekday">
                                        {day}
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className={`calendar-grid ${calendarView}`}>
                            {renderCalendar()}
                        </div>

                        <div className="calendar-modal-footer">
                            <button className="calendar-action-btn secondary" onClick={resetFilter}>
                                초기화
                            </button>
                            <button className="calendar-action-btn primary" onClick={applyDateFilters}>
                                적용하기
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isEditorOpen && (
                <div className="edit-modal-overlay">
                    <div className="edit-modal-content" onClick={(event) => event.stopPropagation()}>
                        <div className="edit-modal-header">
                            <h2 className="edit-modal-title">
                                {editorMode === 'edit' ? '게시글 수정' : '게시글 작성'}
                            </h2>
                            <button className="edit-modal-close-btn" onClick={closeEditor}>
                                <X size={18} />
                            </button>
                        </div>

                        <div className="edit-modal-body">
                            <div className="edit-input-group">
                                <label>제목</label>
                                <input
                                    type="text"
                                    className="edit-title-input"
                                    value={editorState.title}
                                    onChange={(event) => handleEditorFieldChange('title', event.target.value)}
                                    placeholder="제목을 입력해 주세요"
                                />
                            </div>

                            <div className="edit-input-group">
                                <label>장소</label>
                                <div className="edit-input-with-icon" onClick={() => handleAddressSearch(editorMode)}>
                                    <MapPin size={16} className="input-icon" />
                                    <input
                                        type="text"
                                        value={editorState.displayAddress || editorState.address}
                                        readOnly
                                        placeholder="장소를 검색해 주세요"
                                    />
                                </div>
                            </div>

                            <div className="edit-row">
                                <div className="edit-input-group flex-1">
                                    <label>날짜</label>
                                    <input
                                        type="date"
                                        value={editorState.date}
                                        onChange={(event) => handleEditorFieldChange('date', event.target.value)}
                                    />
                                </div>
                                <div className="edit-input-group flex-1">
                                    <label>시간</label>
                                    <input
                                        type="time"
                                        value={editorState.time}
                                        onChange={(event) => handleEditorFieldChange('time', event.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="edit-row">
                                <div className="edit-input-group flex-1">
                                    <label>금액</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={editorState.spentAmount}
                                        onChange={(event) => handleEditorFieldChange('spentAmount', event.target.value)}
                                        placeholder="0"
                                    />
                                </div>
                                <div className="edit-input-group flex-1">
                                    <label>해시태그</label>
                                    <input
                                        type="text"
                                        value={editorState.hashtagsText}
                                        onChange={(event) => handleEditorFieldChange('hashtagsText', event.target.value)}
                                        placeholder="#모임, #기록"
                                    />
                                </div>
                            </div>

                            <div className="edit-input-group">
                                <div className="edit-label-row">
                                    <label>상세 내용</label>
                                    <button
                                        type="button"
                                        className={`ai-generate-btn ${isAiLoading ? 'loading' : ''}`}
                                        onClick={handleAiGenerate}
                                        disabled={editorState.images.length === 0 || isAiLoading}
                                        title={editorState.images.length === 0 ? '사진을 먼저 업로드하세요' : 'AI로 글 생성'}
                                    >
                                        {isAiLoading ? '✨ 생성 중...' : '✨ AI 글 생성'}
                                    </button>
                                </div>
                                <textarea
                                    value={editorState.content}
                                    onChange={(event) => handleEditorFieldChange('content', event.target.value)}
                                    placeholder="상세 내용을 작성해 주세요"
                                />
                            </div>

                            <div className="edit-input-group">
                                <label>
                                    사진 관리 ({displayImagesCount}/10)
                                </label>
                                <div className="edit-image-list">
                                    {previewImageUrls.map((imageUrl, index) => (
                                        <div 
                                            key={`img-${imageUrl}-${index}`} 
                                            className={`edit-image-item ${draggedIndex === index ? 'dragging' : ''} ${dragOverIndex === index ? 'drag-over' : ''}`}
                                            draggable
                                            onDragStart={(e) => handleDragStart(e, index)}
                                            onDragEnd={handleDragEnd}
                                            onDragOver={(e) => handleDragOver(e, index)}
                                            onDragLeave={(e) => handleDragLeave(e, index)}
                                            onDrop={(e) => handleDrop(e, index)}
                                        >
                                            <img src={imageUrl} alt="" />
                                            <div className="drag-handle-indicator" />
                                            <button
                                                className="remove-image-btn"
                                                onClick={() => removeImage(index)}
                                            >
                                                <X size={14} color="#FFF" />
                                            </button>
                                        </div>
                                    ))}

                                    {displayImagesCount < 10 && (
                                        <button
                                            type="button"
                                            className="edit-add-image-placeholder"
                                            onClick={() => imageInputRef.current?.click()}
                                        >
                                            <span>사진 추가</span>
                                        </button>
                                    )}
                                </div>
                                <input
                                    ref={imageInputRef}
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    style={{ display: 'none' }}
                                    onChange={handleImageChange}
                                />
                            </div>
                        </div>

                        <div className="edit-modal-footer">
                            <button className="edit-action-btn secondary" onClick={closeEditor}>
                                취소
                            </button>
                            <button className="edit-action-btn primary" onClick={handleSubmitEditor}>
                                저장하기
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isImgModalOpen && (
                <div className="image-modal-overlay" onClick={closeImgModal}>
                    <button className="modal-close-btn" onClick={closeImgModal}>
                        <X size={24} color="#FFF" />
                    </button>
                    <div className="modal-content" onClick={(event) => event.stopPropagation()}>
                        <button
                            className={`modal-nav-btn prev ${activeImageIndex === 0 ? 'hidden' : ''}`}
                            onClick={handlePrevImage}
                            disabled={activeImageIndex === 0}
                        >
                            <ChevronLeft size={32} color="#FFF" />
                        </button>
                        <div
                            className="modal-image-container"
                            ref={modalScrollRef}
                            onScroll={handleImgModalScroll}
                        >
                            {modalImages.map((imageUrl, index) => (
                                <div key={`${imageUrl}-${index}`} className="modal-image-wrapper">
                                    <img
                                        src={imageUrl}
                                        alt={`확대 사진 ${index + 1}`}
                                        className="modal-full-img"
                                    />
                                </div>
                            ))}
                        </div>
                        <button
                            className={`modal-nav-btn next ${activeImageIndex === modalImages.length - 1 ? 'hidden' : ''
                                }`}
                            onClick={handleNextImage}
                            disabled={activeImageIndex === modalImages.length - 1}
                        >
                            <ChevronRight size={32} color="#FFF" />
                        </button>
                        {modalImages.length > 1 && (
                            <div className="modal-pagination">
                                {modalImages.map((_, index) => (
                                    <div
                                        key={`dot-${index}`}
                                        className={`pagination-dot ${index === activeImageIndex ? 'active' : ''}`}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {deleteConfirm && (
                <div className="delete-modal-overlay" onClick={() => setDeleteConfirm(null)}>
                    <div className="delete-modal-content" onClick={(event) => event.stopPropagation()}>
                        <div className="delete-modal-header">
                            <h3 className="delete-modal-title">댓글 삭제</h3>
                        </div>
                        <div className="delete-modal-body">
                            <p className="delete-modal-message">댓글을 삭제하시겠습니까?</p>
                            <p className="delete-modal-sub">이 작업은 되돌릴 수 없습니다.</p>
                        </div>
                        <div className="delete-modal-footer">
                            <button className="delete-action-btn secondary" onClick={() => setDeleteConfirm(null)}>
                                취소
                            </button>
                            <button className="delete-action-btn danger" onClick={performDeleteComment}>
                                삭제하기
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {postToDelete && (
                <div className="delete-modal-overlay" onClick={() => setPostToDelete(null)}>
                    <div className="delete-modal-content" onClick={(event) => event.stopPropagation()}>
                        <div className="delete-modal-header">
                            <h3 className="delete-modal-title">게시글 삭제</h3>
                        </div>
                        <div className="delete-modal-body">
                            <p className="delete-modal-message">게시글을 삭제하시겠습니까?</p>
                            <p className="delete-modal-sub">이 작업은 되돌릴 수 없습니다.</p>
                        </div>
                        <div className="delete-modal-footer">
                            <button className="delete-action-btn secondary" onClick={() => setPostToDelete(null)}>
                                취소
                            </button>
                            <button className="delete-action-btn danger" onClick={confirmDeletePost}>
                                삭제하기
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isPlaceSearchOpen && (
                <div className="place-search-overlay" onClick={() => setIsPlaceSearchOpen(false)}>
                    <div className="place-search-content" onClick={(event) => event.stopPropagation()}>
                        <div className="place-search-header">
                            <h3 className="place-search-title">장소 검색</h3>
                            <button className="place-search-close" onClick={() => setIsPlaceSearchOpen(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="place-search-body">
                            <div className="place-search-input-group">
                                <input
                                    type="text"
                                    placeholder="장소나 주소를 입력하세요"
                                    value={placeKeyword}
                                    onChange={(event) => setPlaceKeyword(event.target.value)}
                                    onKeyDown={(event) => {
                                        if (event.key === 'Enter') {
                                            searchPlaces(placeKeyword);
                                        }
                                    }}
                                    autoFocus
                                />
                                <button className="place-search-btn" onClick={() => searchPlaces(placeKeyword)}>
                                    검색
                                </button>
                            </div>

                            <div className="place-search-results">
                                {placeResults.length > 0 ? (
                                    placeResults.map((place) => (
                                        <div
                                            key={`${place.id}-${place.place_name}`}
                                            className="place-result-item"
                                            onClick={() => selectPlace(place)}
                                        >
                                            <div className="place-info-top">
                                                <span className="place-name">{place.place_name}</span>
                                                <span className="place-category">
                                                    {place.category_name?.split(' > ').pop() || '장소'}
                                                </span>
                                            </div>
                                            <div className="place-address">
                                                {place.road_address_name || place.address_name}
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="place-no-results">
                                        <p>검색 결과가 없습니다.</p>
                                        <span>장소명이나 주소로 검색해 보세요.</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TimelinePage;
