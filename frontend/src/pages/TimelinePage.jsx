import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadKakaoMapsSdk } from '../lib/kakaoMaps';
import { useTimelineData } from '../timeline/TimelineDataContext';
import {
    ArrowLeft, Plus,
    X,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    Trash2,
    Pencil,
    MapPin,
    MessageSquare
} from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import cameraSvg from '../assets/camera.svg';
import plusSvg from '../assets/plus.svg';
import pencilSvg from '../assets/pencil.svg';
import img1 from '../assets/풍경1.jpg';
import img2 from '../assets/풍경2.jpg';
import img3 from '../assets/풍경3.jpg';
import img4 from '../assets/풍경4.jpg';
import img5 from '../assets/풍경5.jpg';
import img6 from '../assets/풍경6.jpg';
import img7 from '../assets/풍경7.jpg';
import img8 from '../assets/풍경8.jpg';
import img9 from '../assets/풍경9.jpg';
import img10 from '../assets/풍경10.jpg';
import timelineBlue from '../assets/timeline_blue.png';
import timelinePink from '../assets/timeline_pink.png';
import './TimelinePage.css';

const TimelinePage = () => {
    const [isGroupDropdownOpen, setIsGroupDropdownOpen] = useState(false);
    const [selectedGroup, setSelectedGroup] = useState('한강 나들이 모임');
    const groupPickerRef = useRef(null);

    const availableGroups = ['한강 나들이 모임', '동창회', '우리 가족'];

    const navigate = useNavigate();
    const {
        timelineData: sharedTimelineData,
        setTimelineData: setSharedTimelineData,
    } = useTimelineData();

    const [isImgModalOpen, setIsImgModalOpen] = useState(false);
    const [modalImages, setModalImages] = useState([]);
    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const modalScrollRef = useRef(null);

    // Filter states
    const [isCalendarOpen, setIsCalendarOpen] = useState(false);
    const [calendarView, setCalendarView] = useState('days'); // 'days', 'months', 'years'
    const [startDate, setStartDate] = useState(null);
    const [endDate, setEndDate] = useState(null);
    const [currentMonth, setCurrentMonth] = useState(new Date(2026, 6)); // Default to July 2026 as per data

    // Edit states
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [isEditDateCalendarOpen, setIsEditDateCalendarOpen] = useState(false);
    const [editCalendarView, setEditCalendarView] = useState('days'); // 'days', 'months', 'years'
    const [isEditTimePickerOpen, setIsEditTimePickerOpen] = useState(false);
    const [editViewDate, setEditViewDate] = useState(null);

    const editDateRef = useRef(null);
    const editTimeRef = useRef(null);
    const editYearPickerRef = useRef(null);
    const editMonthPickerRef = useRef(null);
    const draggedIndex = useRef(null);
    const [draggingIndex, setDraggingIndex] = useState(null);
    const [dragOverIndex, setDragOverIndex] = useState(null);

    // Create states
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [newItem, setNewItem] = useState({
        title: '',
        date: '',
        time: '',
        address: '',
        displayAddress: '',
        location: null,
        amount: '',
        description: '',
        images: [],
        hashtags: [],
        comments: [],
    });

    // Comment states
    const [openComments, setOpenComments] = useState({}); // Stores open state per timeline id
    const [commentText, setCommentText] = useState({});
    const [editingComment, setEditingComment] = useState(null); // { timelineId, commentId, text }
    const [deleteConfirm, setDeleteConfirm] = useState(null); // { timelineId, commentId }
    const [postToDelete, setPostToDelete] = useState(null); // postId
    const [expandedAddressId, setExpandedAddressId] = useState(null); // ID of expanded address
    const [expandedDescriptions, setExpandedDescriptions] = useState({}); // ID of expanded description

    // Place Search states
    const [isPlaceSearchOpen, setIsPlaceSearchOpen] = useState(false);
    const [placeKeyword, setPlaceKeyword] = useState('');
    const [placeResults, setPlaceResults] = useState([]);
    const [placeSearchTarget, setPlaceSearchTarget] = useState('new'); // 'new' or 'editing'
    const [isKakaoReady, setIsKakaoReady] = useState(false);

    useEffect(() => {
        let isMounted = true;

        loadKakaoMapsSdk()
            .then(() => {
                if (isMounted) {
                    setIsKakaoReady(true);
                }
            })
            .catch((error) => {
                console.error('Failed to load Kakao Maps SDK', error);
            });

        return () => {
            isMounted = false;
        };
    }, []);

    const initialTimelineData = [
        {
            id: 1,
            date: '2026.07.25',
            summaryText: '또모다치 여름 바다 여행',
            images: [img1, img2, img3, img4],
            imageIcon: cameraSvg,
            imageText: '사진 업로드 하기',
            iconUrl: '☕',
            title: '해운대 카페',
            time: '14:30',
            address: '부산광역시 해운대구 우동 1234',
            amount: '-₩32,500',
            description: '바다가 보이는 예쁜 카페',
            comments: [
                { id: 1, author: '김싸피', text: '여기 카페 진짜 예쁘네요! 다음에 같이 가요.', date: '2026.07.25', time: '14:45' },
                { id: 2, author: '이루다', text: '오 사진 잘 나왔다 ㅎㅎ', date: '2026.07.25', time: '15:10' }
            ]
        },
        {
            id: 2,
            date: '2026.07.25',
            summaryText: '또모다치 여름 바다 여행',
            images: [],
            imageIcon: cameraSvg,
            imageText: '사진 업로드 하기',
            iconUrl: '⛽',
            title: '드라이브 주유소',
            time: '16:00',
            address: '부산광역시 기장군 해안로 567',
            amount: '-₩50,000',
            description: '"해안 도로 드라이브"',
            comments: []
        },
        {
            id: 3,
            date: '2026.07.25',
            summaryText: '또모다치 여름 바다 여행',
            images: [img5, img6, img7, img8, img9, img10],
            imageIcon: cameraSvg,
            imageText: '사진 업로드 하기',
            iconUrl: '🍰',
            title: '서면카페',
            time: '18:00',
            address: '부산광역시 부산진구 중앙대로 789',
            amount: '-₩18,000',
            description: '서면역에서 또모다치 모임',
            comments: [
                { id: 3, author: '박지성', text: '케이크 맛있어 보여요!', date: '2026.07.25', time: '18:30' }
            ]
        },
        {
            id: 4,
            date: '2026.07.23',
            summaryText: '우정 가득 캠핑 여행',
            images: [img1, img2, img3, img4, img5, img6, img7, img8, img9, img10],
            imageIcon: cameraSvg,
            imageText: '사진 업로드 하기',
            iconUrl: '🏝️',
            title: '광안리 해변 산책',
            time: '11:00',
            address: '부산광역시 수영구 광안해변로 123',
            amount: '-₩15,000',
            description: '여행 마지막 날, 광안리에서 보낸 즐거운 시간'
        }
    ];

    const [timelineData, setTimelineData] = [
        sharedTimelineData ?? initialTimelineData,
        setSharedTimelineData,
    ];

    // Lock body scroll when any modal is open
    useEffect(() => {
        if (isEditModalOpen || isCreateModalOpen || isImgModalOpen || isCalendarOpen || !!deleteConfirm || !!postToDelete) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'auto';
        }

        // 컴포넌트 언마운트 시 초기화
        return () => {
            document.body.style.overflow = 'auto';
        };
    }, [isEditModalOpen, isCreateModalOpen, isImgModalOpen, isCalendarOpen, deleteConfirm, postToDelete]);

    // 모달 및 피커 외부 클릭 감지
    useEffect(() => {
        const handleClickOutside = (event) => {
            // 연도 피커 외부 클릭
            if (editCalendarView === 'years' && editYearPickerRef.current && !editYearPickerRef.current.contains(event.target)) {
                setEditCalendarView('days');
            }
            // 월 피커 외부 클릭
            if (editCalendarView === 'months' && editMonthPickerRef.current && !editMonthPickerRef.current.contains(event.target)) {
                setEditCalendarView('days');
            }
        };

        if (editCalendarView !== 'days') {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [editCalendarView]);

    const openImgModal = (images, index) => {
        setModalImages(images);
        setActiveImageIndex(index);
        setIsImgModalOpen(true);
    };

    const closeImgModal = () => {
        setIsImgModalOpen(false);
    };

    const handleImgModalScroll = () => {
        if (modalScrollRef.current) {
            const scrollLeft = modalScrollRef.current.scrollLeft;
            const itemWidth = modalScrollRef.current.clientWidth;
            const newIndex = Math.round(scrollLeft / itemWidth);
            setActiveImageIndex(newIndex);
        }
    };

    const nextImage = (e) => {
        if (e) e.stopPropagation();
        if (activeImageIndex < modalImages.length - 1 && modalScrollRef.current) {
            const itemWidth = modalScrollRef.current.clientWidth;
            modalScrollRef.current.scrollTo({
                left: (activeImageIndex + 1) * itemWidth,
                behavior: 'smooth'
            });
        }
    };

    const prevImage = (e) => {
        if (e) e.stopPropagation();
        if (activeImageIndex > 0 && modalScrollRef.current) {
            const itemWidth = modalScrollRef.current.clientWidth;
            modalScrollRef.current.scrollTo({
                left: (activeImageIndex - 1) * itemWidth,
                behavior: 'smooth'
            });
        }
    };

    React.useEffect(() => {
        if (isImgModalOpen && modalScrollRef.current) {
            const itemWidth = modalScrollRef.current.clientWidth;
            modalScrollRef.current.scrollLeft = activeImageIndex * itemWidth;
        }
    }, [isImgModalOpen]);

    React.useEffect(() => {
        const handleKeyDown = (e) => {
            if (!isImgModalOpen) return;

            if (e.key === 'ArrowRight') {
                nextImage();
            } else if (e.key === 'ArrowLeft') {
                prevImage();
            } else if (e.key === 'Escape') {
                closeImgModal();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isImgModalOpen, activeImageIndex, modalImages.length]);

    // Calendar logic
    const daysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

    const handleDateClick = (date) => {
        if (!startDate || (startDate && endDate)) {
            setStartDate(date);
            setEndDate(null);
        } else if (startDate && !endDate) {
            if (date < startDate) {
                setEndDate(startDate);
                setStartDate(date);
            } else {
                setEndDate(date);
            }
        }
    };

    const isSelected = (date) => {
        if (startDate && date.getTime() === startDate.getTime()) return 'selected start';
        if (endDate && date.getTime() === endDate.getTime()) return 'selected end';
        if (startDate && endDate && date > startDate && date < endDate) return 'in-range';
        return '';
    };

    const resetFilter = () => {
        setStartDate(null);
        setEndDate(null);
    };

    const filteredData = timelineData.filter(item => {
        if (!startDate) return true;
        const itemDate = new Date(item.date.replace(/\./g, '-'));
        if (startDate && !endDate) {
            return itemDate.getTime() === startDate.getTime();
        }
        if (startDate && endDate) {
            return itemDate >= startDate && itemDate <= endDate;
        }
        return true;
    });

    const switchView = () => {
        if (calendarView === 'days') setCalendarView('months');
        else if (calendarView === 'months') setCalendarView('years');
        else setCalendarView('days');
    };

    const handleMonthSelect = (monthIdx) => {
        setCurrentMonth(new Date(currentMonth.getFullYear(), monthIdx));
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

            for (let i = 0; i < startDay; i++) {
                days.push(<div key={`empty-${i}`} className="calendar-day empty"></div>);
            }

            for (let d = 1; d <= totalDays; d++) {
                const date = new Date(year, month, d);
                days.push(
                    <div
                        key={d}
                        className={`calendar-day ${isSelected(date)}`}
                        onClick={() => handleDateClick(date)}
                    >
                        {d}
                    </div>
                );
            }
            return days;
        }

        if (calendarView === 'months') {
            const months = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];
            return months.map((m, idx) => (
                <div
                    key={m}
                    className={`calendar-month-item ${idx === month ? 'active' : ''}`}
                    onClick={() => handleMonthSelect(idx)}
                >
                    {m}
                </div>
            ));
        }

        if (calendarView === 'years') {
            const currentYear = new Date().getFullYear();
            const years = [];
            for (let y = currentYear - 5; y <= currentYear + 5; y++) {
                years.push(
                    <div
                        key={y}
                        className={`calendar-year-item ${y === year ? 'active' : ''}`}
                        onClick={() => handleYearSelect(y)}
                    >
                        {y}
                    </div>
                );
            }
            return years;
        }
    };

    const renderCalendarHeader = () => {
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth();

        if (calendarView === 'years') {
            return <span className="calendar-header-title">년도 선택</span>;
        }
        if (calendarView === 'months') {
            return <span className="calendar-header-title">{year}년</span>;
        }
        return <span className="calendar-header-title">{year}년 {month + 1}월</span>;
    };

    const handlePrev = () => {
        if (calendarView === 'days') {
            setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
        } else if (calendarView === 'months') {
            setCurrentMonth(new Date(currentMonth.getFullYear() - 1, currentMonth.getMonth()));
        }
    };

    const handleNext = () => {
        if (calendarView === 'days') {
            setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
        } else if (calendarView === 'months') {
            setCurrentMonth(new Date(currentMonth.getFullYear() + 1, currentMonth.getMonth()));
        }
    };

    // Edit Post Logic
    const openEditModal = (e, item) => {
        e.stopPropagation();
        setEditingItem({ ...item });
        setEditViewDate(new Date(item.date.replace(/\./g, '-')));
        setEditCalendarView('days');
        setIsEditModalOpen(true);
    };

    const closeEditModal = () => {
        setIsEditModalOpen(false);
        setEditingItem(null);
        setEditViewDate(null);
        setIsEditDateCalendarOpen(false);
        setIsEditTimePickerOpen(false);
        setEditCalendarView('days');
    };

    const openCreateModal = () => {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');

        setNewItem({
            title: '',
            date: `${year}.${month}.${day}`,
            time: `${hours}:${minutes}`,
            address: '',
            displayAddress: '',
            location: null,
            amount: '',
            description: '',
            images: [],
            hashtags: [],
            comments: [],
        });
        setEditViewDate(now);
        setEditCalendarView('days');
        setIsCreateModalOpen(true);
    };

    const closeCreateModal = () => {
        setIsCreateModalOpen(false);
        setIsEditDateCalendarOpen(false);
        setIsEditTimePickerOpen(false);
        setEditCalendarView('days');
    };

    const handleCreateSave = () => {
        if (!newItem.title.trim()) {
            alert('제목을 입력해주세요.');
            return;
        }
        const createdItem = {
            ...newItem,
            id: Date.now(),
            displayAddress: newItem.displayAddress || newItem.address,
            location: newItem.location ?? null,
            hashtags: newItem.hashtags ?? [],
            comments: newItem.comments ?? [],
            imageIcon: cameraSvg,
            imageText: '사진 업로드 하기',
            iconUrl: '📝'
        };
        setTimelineData([createdItem, ...timelineData]);
        closeCreateModal();
    };

    const handleDeletePostIconClick = (id) => {
        setPostToDelete(id);
    };

    const confirmDeletePost = () => {
        if (!postToDelete) return;
        setTimelineData(prev => prev.filter(item => item.id !== postToDelete));
        setPostToDelete(null);
    };

    const cancelDeletePost = () => {
        setPostToDelete(null);
    };

    const toggleComments = (id) => {
        setOpenComments(prev => ({
            ...prev,
            [id]: !prev[id]
        }));
    };

    const handleCommentChange = (id, text) => {
        setCommentText({ ...commentText, [id]: text });
    };

    const submitComment = (id) => {
        const text = commentText[id];
        if (!text || !text.trim()) return;

        const now = new Date();
        const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

        const updatedData = timelineData.map(item => {
            if (item.id === id) {
                const newComment = {
                    id: Date.now(),
                    author: '나',
                    text: text,
                    date: dateStr,
                    time: timeStr
                };
                return { ...item, comments: [...(item.comments || []), newComment] };
            }
            return item;
        });

        setTimelineData(updatedData);
        setCommentText({ ...commentText, [id]: '' });
    };

    const handleDeleteComment = (timelineId, commentId) => {
        setDeleteConfirm({ timelineId, commentId });
    };

    const performDeleteComment = () => {
        if (!deleteConfirm) return;
        const { timelineId, commentId } = deleteConfirm;

        const updatedData = timelineData.map(item => {
            if (item.id === timelineId) {
                return {
                    ...item,
                    comments: item.comments.filter(c => c.id !== commentId)
                };
            }
            return item;
        });
        setTimelineData(updatedData);
        setDeleteConfirm(null);
    };

    const cancelDeleteComment = () => {
        setDeleteConfirm(null);
    };

    const handleStartEditComment = (timelineId, commentId, text) => {
        setEditingComment({ timelineId, commentId, text });
    };

    const handleCancelEditComment = () => {
        setEditingComment(null);
    };

    const handleUpdateComment = () => {
        if (!editingComment) return;
        const { timelineId, commentId, text } = editingComment;
        if (!text || !text.trim()) return;

        const updatedData = timelineData.map(item => {
            if (item.id === timelineId) {
                return {
                    ...item,
                    comments: item.comments.map(c =>
                        c.id === commentId ? { ...c, text } : c
                    )
                };
            }
            return item;
        });
        setTimelineData(updatedData);
        setEditingComment(null);
    };

    const handleEditChange = (field, value) => {
        if (isEditModalOpen) {
            setEditingItem(prev => ({
                ...prev,
                [field]: value
            }));
        } else if (isCreateModalOpen) {
            setNewItem(prev => ({
                ...prev,
                [field]: value
            }));
        }
    };

    const handleSaveEdit = () => {
        setTimelineData(prev => prev.map(item =>
            item.id === editingItem.id ? editingItem : item
        ));
        closeEditModal();
    };

    const handleAddressSearch = (target) => {
        setPlaceSearchTarget(target);
        setPlaceKeyword('');
        setPlaceResults([]);
        setIsPlaceSearchOpen(true);
    };

    const searchPlaces = (keyword) => {
        if (!keyword.trim()) return;
        if (!isKakaoReady && !(window.kakao && window.kakao.maps)) {
            alert('지도를 아직 불러오는 중이에요. 잠시 후 다시 시도해주세요.');
            return;
        }

        const executeSearch = () => {
            try {
                if (!window.kakao || !window.kakao.maps || !window.kakao.maps.services) {
                    throw new Error('Kakao services missing');
                }
                const ps = new window.kakao.maps.services.Places();
                ps.keywordSearch(keyword, (data, status) => {
                    if (status === window.kakao.maps.services.Status.OK) {
                        setPlaceResults(data);
                    } else if (status === window.kakao.maps.services.Status.ZERO_RESULT) {
                        setPlaceResults([]);
                        alert('검색 결과가 없습니다.');
                    } else {
                        alert(`장소 검색 실패 (상태: ${status})\n카카오 개발자 콘솔에서 도메인(localhost:5174) 등록을 확인해 주세요.`);
                    }
                });
            } catch (err) {
                console.error('Kakao search error:', err);
                alert('카카오 지도 라이브러리 초기화에 실패했습니다. [Ctrl+F5]를 눌러 새로고침 후 다시 시도해 주세요.');
            }
        };

        if (window.kakao && window.kakao.maps && window.kakao.maps.services) {
            executeSearch();
        } else if (window.kakao && window.kakao.maps) {
            window.kakao.maps.load(executeSearch);
        } else {
            // SDK가 아예 없는 경우 다시 한번 로드를 시도하거나 안내
            console.warn('Kakao SDK not found. Attempting to check script tag...');
            alert('카카오 지도 API를 불러오는 중입니다. 잠시 후 다시 시도해 주세요.\n지속적으로 발생할 경우 인터넷 연결과 도메인 등록을 확인해 주세요.');
        }
    };

    const selectPlace = (place) => {
        const address = place.road_address_name || place.address_name;
        const placeName = place.place_name;
        const displayAddress = `${placeName} (${address})`;
        const nextLocation = {
            lat: Number(place.y),
            lng: Number(place.x),
        };

        if (placeSearchTarget === 'new') {
            setNewItem(prev => ({
                ...prev,
                address: displayAddress,
                displayAddress,
                location: nextLocation,
            }));
        } else {
            setEditingItem(prev => ({
                ...prev,
                address: displayAddress,
                displayAddress,
                location: nextLocation,
            }));
        }
        setIsPlaceSearchOpen(false);
    };

    const toggleAddressExpand = (e, id) => {
        e.stopPropagation();
        setExpandedAddressId(expandedAddressId === id ? null : id);
    };

    React.useEffect(() => {
        const handleClickOutside = (event) => {
            if (editDateRef.current && !editDateRef.current.contains(event.target)) {
                setIsEditDateCalendarOpen(false);
            }
            if (editTimeRef.current && !editTimeRef.current.contains(event.target)) {
                setIsEditTimePickerOpen(false);
            }
            if (groupPickerRef.current && !groupPickerRef.current.contains(event.target)) {
                setIsGroupDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isEditDateCalendarOpen, isEditTimePickerOpen]); // Added dependencies for clarity

    const handleEditDateSelect = (date) => {
        const dateStr = `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
        handleEditChange('date', dateStr);
        setIsEditDateCalendarOpen(false);
    };

    const handleEditPrev = (e) => {
        e.stopPropagation();
        if (editCalendarView === 'days') {
            setEditViewDate(new Date(editViewDate.getFullYear(), editViewDate.getMonth() - 1, 1));
        } else if (editCalendarView === 'months') {
            setEditViewDate(new Date(editViewDate.getFullYear() - 1, editViewDate.getMonth(), 1));
        }
    };

    const handleEditNext = (e) => {
        e.stopPropagation();
        if (editCalendarView === 'days') {
            setEditViewDate(new Date(editViewDate.getFullYear(), editViewDate.getMonth() + 1, 1));
        } else if (editCalendarView === 'months') {
            setEditViewDate(new Date(editViewDate.getFullYear() + 1, editViewDate.getMonth(), 1));
        }
    };

    const handleEditMonthSelect = (idx) => {
        setEditViewDate(new Date(editViewDate.getFullYear(), idx, 1));
        setEditCalendarView('days');
    };

    const handleEditYearSelect = (year) => {
        setEditViewDate(new Date(year, editViewDate.getMonth(), 1));
        setEditCalendarView('months');
    };

    const removeImage = (index) => {
        if (isEditModalOpen) {
            const newImages = [...editingItem.images];
            newImages.splice(index, 1);
            setEditingItem({ ...editingItem, images: newImages });
        } else if (isCreateModalOpen) {
            const newImages = [...newItem.images];
            newImages.splice(index, 1);
            setNewItem({ ...newItem, images: newImages });
        }
    };

    const handleImageDragStart = (e, index) => {
        draggedIndex.current = index;
        setDraggingIndex(index);
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleImageDragOver = (e, index) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (draggedIndex.current !== null && draggedIndex.current !== index) {
            setDragOverIndex(index);
        }
    };

    const handleImageDragLeave = (e) => {
        // relatedTarget이 자식 요소가 아닐 때만 초기화
        if (!e.currentTarget.contains(e.relatedTarget)) {
            setDragOverIndex(null);
        }
    };

    const handleImageDrop = (e, index) => {
        e.preventDefault();
        const from = draggedIndex.current;
        setDragOverIndex(null);
        if (from === null || from === index) {
            setDraggingIndex(null);
            draggedIndex.current = null;
            return;
        }
        const reorder = (arr) => {
            const newArr = [...arr];
            const [moved] = newArr.splice(from, 1);
            newArr.splice(index, 0, moved);
            return newArr;
        };
        if (isEditModalOpen) {
            setEditingItem(prev => ({ ...prev, images: reorder(prev.images) }));
        } else if (isCreateModalOpen) {
            setNewItem(prev => ({ ...prev, images: reorder(prev.images) }));
        }
        draggedIndex.current = null;
        setDraggingIndex(null);
    };

    const handleImageDragEnd = () => {
        draggedIndex.current = null;
        setDraggingIndex(null);
        setDragOverIndex(null);
    };

    const renderEditCalendar = () => {
        const currentItem = isEditModalOpen ? editingItem : newItem;
        if (!currentItem || !editViewDate) return null;
        const currentDate = new Date(currentItem.date.replace(/\./g, '-'));
        const year = editViewDate.getFullYear();
        const month = editViewDate.getMonth();

        return (
            <div style={{ position: 'relative' }}>
                <div className="edit-picker-header">
                    <button className="picker-nav-btn" onClick={handleEditPrev}><ChevronLeft size={18} /></button>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <div style={{ position: 'relative' }}>
                            <span className={`picker-header-title ${editCalendarView === 'years' ? 'active' : ''}`} onClick={() => setEditCalendarView(editCalendarView === 'years' ? 'days' : 'years')}>
                                {year}년
                            </span>
                            {editCalendarView === 'years' && (
                                <div className="edit-picker-container scroll-picker year-picker-overlay" ref={editYearPickerRef}>
                                    {(() => {
                                        const currentYear = new Date().getFullYear();
                                        const years = [];
                                        for (let y = currentYear - 10; y <= currentYear + 10; y++) years.push(y);
                                        return years.map(y => (
                                            <div key={y} className={`picker-scroll-item ${y === year ? 'active' : ''}`} onClick={() => handleEditYearSelect(y)}>
                                                {y}
                                            </div>
                                        ));
                                    })()}
                                </div>
                            )}
                        </div>
                        <div style={{ position: 'relative' }}>
                            <span className={`picker-header-title ${editCalendarView === 'months' ? 'active' : ''}`} onClick={() => setEditCalendarView(editCalendarView === 'months' ? 'days' : 'months')}>
                                {month + 1}월
                            </span>
                            {editCalendarView === 'months' && (
                                <div className="edit-picker-container scroll-picker month-picker-overlay" ref={editMonthPickerRef}>
                                    {['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'].map((m, idx) => (
                                        <div key={m} className={`picker-scroll-item ${idx === month ? 'active' : ''}`} onClick={() => handleEditMonthSelect(idx)}>
                                            {m}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                    <button className="picker-nav-btn" onClick={handleEditNext}><ChevronRight size={18} /></button>
                </div>

                <div className={`calendar-grid days ${editCalendarView !== 'days' ? 'dimmed' : ''}`}>
                    {(() => {
                        const totalDays = daysInMonth(year, month);
                        const startDay = firstDayOfMonth(year, month);
                        const days = [];
                        for (let i = 0; i < startDay; i++) days.push(<div key={`empty-${i}`} className="calendar-day empty"></div>);
                        for (let d = 1; d <= totalDays; d++) {
                            const date = new Date(year, month, d);
                            const isSelected = date.getDate() === currentDate.getDate() && date.getMonth() === currentDate.getMonth() && date.getFullYear() === currentDate.getFullYear();
                            days.push(
                                <div key={d} className={`calendar-day ${isSelected ? 'selected' : ''}`} onClick={() => handleEditDateSelect(date)}>
                                    {d}
                                </div>
                            );
                        }
                        return days;
                    })()}
                </div>
            </div>
        );
    };

    const renderTimePicker = () => {
        const currentItem = isEditModalOpen ? editingItem : newItem;
        const times = [];
        for (let h = 0; h < 24; h++) {
            const hStr = String(h).padStart(2, '0');
            ['00', '30'].forEach(m => {
                const timeStr = `${hStr}:${m}`;
                times.push(
                    <div key={timeStr} className={`time-picker-item ${currentItem.time === timeStr ? 'active' : ''}`} onClick={() => handleEditTimeSelect(timeStr)}>
                        {timeStr}
                    </div>
                );
            });
        }
        return times;
    };

    const handleEditTimeSelect = (time) => {
        handleEditChange('time', time);
        setIsEditTimePickerOpen(false);
    };

    const handleEditTimeChange = (value) => {
        // 숫자만 남기기
        let filtered = value.replace(/[^0-9]/g, '');

        // 최대 4자리 (HHMM)
        if (filtered.length > 4) filtered = filtered.slice(0, 4);

        let hh = filtered.slice(0, 2);
        let mm = filtered.slice(2, 4);

        // 시간(HH) 유효성 검사 (00-24)
        if (hh.length === 2) {
            const hInt = parseInt(hh);
            if (hInt > 24) hh = '24';
        }

        // 분(MM) 유효성 검사 (00-59)
        if (mm.length === 2) {
            const mInt = parseInt(mm);
            if (hh === '24') {
                mm = '00'; // 24시인 경우 00분만 허용
            } else if (mInt > 59) {
                mm = '59';
            }
        } else if (mm.length === 1 && hh === '24') {
            // 24시 상태에서 분을 입력하려고 하면 0으로 고정
            mm = '0';
        }

        let result = hh;
        if (filtered.length >= 3) {
            result += ':' + mm;
        } else if (filtered.length === 2 && value.endsWith(':')) {
            // 사용자가 직접 콜론을 입력한 경우 허용
            result += ':';
        }

        handleEditChange('time', result);
    };

    return (
        <div className="timeline-page">
            <header className="detail-header desktop-only-flex">
                <div className="header-actions">
                    <NotificationDropdown />
                    <GroupContextMenu groupId={1} groupName={selectedGroup} />
                </div>
            </header>

            <header className="timeline-header">
                <div className="timeline-header-top">
                    <div className="timeline-header-left">
                        <div className="title-group">
                            <div className="timeline-group-selector" ref={groupPickerRef}>
                                <h1 className="header-title clickable" onClick={() => setIsGroupDropdownOpen(!isGroupDropdownOpen)}>
                                    <span className="header-title-text">{selectedGroup}</span>
                                    <ChevronDown size={24} className={`chevron-down-icon ${isGroupDropdownOpen ? 'rotate' : ''}`} />
                                </h1>
                                {isGroupDropdownOpen && (
                                    <div className="timeline-dropdown-menu">
                                        {availableGroups.map(group => (
                                            <div
                                                key={group}
                                                className={`timeline-dropdown-item ${selectedGroup === group ? 'active' : ''}`}
                                                onClick={() => {
                                                    setSelectedGroup(group);
                                                    setIsGroupDropdownOpen(false);
                                                }}
                                            >
                                                {group}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <button
                                className="header-calendar-btn"
                                title="날짜 필터"
                                onClick={() => { setIsCalendarOpen(true); setCalendarView('days'); }}
                            >
                                <svg viewBox="0 0 24 24" className="header-calendar-svg" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M19 4H5C3.89 4 3 4.9 3 6V20C3 21.1 3.89 22 5 22H19C20.1 22 21 21.1 21 20V6C21 4.9 20.1 4 19 4ZM19 20H5V10H19V20ZM19 8H5V6H19V8ZM7 12H9V14H7V12ZM11 12H13V14H11V12ZM15 12H17V14H15V12ZM7 16H9V18H7V16ZM11 16H13V18H11V16ZM15 16H17V18H15V16Z" />
                                </svg>
                            </button>
                            <button className="timeline-edit-btn desktop-only-flex" onClick={openCreateModal}>
                                <img src={pencilSvg} alt="edit" className="pencil-icon" />
                            </button>
                            <button
                                className="header-map-btn"
                                type="button"
                                onClick={() => navigate('/timeline/map')}
                            >
                                <MapPin size={18} />
                                <span>지도</span>
                            </button>
                        </div>
                    </div>

                    <div className="header-actions mobile-only-flex">
                        <button className="icon-btn-sm timeline-map-mobile-btn" onClick={() => navigate('/timeline/map')}>
                            <MapPin size={18} />
                        </button>
                        <button className="icon-btn-sm" onClick={openCreateModal}>
                            <img src={pencilSvg} alt="edit" className="pencil-icon" style={{ width: '1.2rem', height: '1.2rem' }} />
                        </button>
                        <NotificationDropdown />
                        <GroupContextMenu groupId={1} groupName={selectedGroup} />
                    </div>
                </div>
            </header>

            <div className="timeline-content">
                <div className="timeline-list">
                    {filteredData.length > 0 ? (
                        filteredData
                            .sort((a, b) => {
                                if (b.date !== a.date) return b.date.localeCompare(a.date);
                                return b.time.localeCompare(a.time);
                            })
                            .map((item, index, array) => {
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
                                        <div className="timeline-item">
                                            <div className="timeline-line-container">
                                                <div className="timeline-dot-wrapper">
                                                    <div className="timeline-dot"></div>
                                                </div>
                                                {index !== filteredData.length - 1 && <div className="timeline-line"></div>}
                                                {index === filteredData.length - 1 && <div className="timeline-line flex-rest"></div>}
                                            </div>
                                            <div className="timeline-card">
                                                <div className="timeline-card-header">
                                                    <h3 className="info-title">{item.title}</h3>
                                                    <div className="card-top-actions">
                                                        <div className="edit-post-container" title="게시글 수정" onClick={(e) => openEditModal(e, item)}>
                                                            <Pencil size={17} className="pencil-icon-lucide" />
                                                        </div>
                                                        <div className="delete-post-container" title="게시글 삭제" onClick={() => handleDeletePostIconClick(item.id)}>
                                                            <Trash2 size={17} className="trash-icon" />
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="timeline-card-image-area">
                                                    {item.images && item.images.length > 0 ? (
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

                                                            {item.images.slice(1, 10).map((imgUrl, imgIndex) => (
                                                                <div key={imgIndex + 1} className="timeline-image-wrapper desktop-only-flex">
                                                                    <img
                                                                        src={imgUrl}
                                                                        alt={`타임라인 사진 ${imgIndex + 2}`}
                                                                        className="timeline-gallery-img"
                                                                        onClick={() => openImgModal(item.images, imgIndex + 1)}
                                                                    />
                                                                </div>
                                                            ))}

                                                            {item.images.length < 10 && (
                                                                <div className="timeline-add-photo-btn">
                                                                    <img src={plusSvg} alt="plus" className="add-photo-icon" />
                                                                    <span className="add-photo-text">사진 추가하기</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <div className="timeline-card-placeholder">
                                                            <img src={item.imageIcon} alt="camera" className="image-icon" />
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
                                                                            onClick={(e) => toggleAddressExpand(e, item.id)}
                                                                        >
                                                                            {item.time} · {item.address}
                                                                        </p>
                                                                        <button
                                                                            className="address-map-btn"
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                navigate('/timeline/map', { state: { targetId: item.id, location: item.location } });
                                                                            }}
                                                                            title="지도로 보기"
                                                                        >
                                                                            <MapPin size={14} />
                                                                        </button>
                                                                    </div>
                                                            </div>
                                                        </div>
                                                        <div className="info-right">
                                                            <span className="info-amount">{item.amount}</span>
                                                        </div>
                                                    </div>
                                                    {item.description && (() => {
                                                        const MAX = 300;
                                                        const isLong = item.description.length > MAX;
                                                        const isExpanded = expandedDescriptions[item.id];
                                                        const displayText = isLong && !isExpanded
                                                            ? item.description.slice(0, MAX)
                                                            : item.description;
                                                        return (
                                                            <p
                                                                className={`info-description${isLong ? ' truncatable' : ''}`}
                                                                onClick={() => isLong && setExpandedDescriptions(prev => ({ ...prev, [item.id]: !prev[item.id] }))}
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
                                                        <div className="comment-container" title="댓글" onClick={() => toggleComments(item.id)}>
                                                            <MessageSquare size={20} className="comment-icon-lucide" />
                                                            {item.comments && item.comments.length > 0 && (
                                                                <span className="comment-count">+{item.comments.length}</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Comments Section */}
                                                <div className={`timeline-comments-section ${openComments[item.id] ? 'open' : ''}`}>
                                                    <div className="comments-list">
                                                        {item.comments && item.comments.length > 0 ? (
                                                            item.comments.map(comment => (
                                                                <div key={comment.id} className="comment-item">
                                                                    <div className="comment-header">
                                                                        <div className="comment-meta-left">
                                                                            <span className="comment-author">{comment.author}</span>
                                                                            <span className="comment-time">{comment.date} {comment.time}</span>
                                                                        </div>
                                                                        {comment.author === '나' && (
                                                                            <div className="comment-actions">
                                                                                <button className="comment-action-btn" onClick={() => handleStartEditComment(item.id, comment.id, comment.text)}>수정</button>
                                                                                <button className="comment-action-btn delete" onClick={() => handleDeleteComment(item.id, comment.id)}>삭제</button>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                    {editingComment && editingComment.commentId === comment.id ? (
                                                                        <div className="comment-edit-area">
                                                                            <input
                                                                                type="text"
                                                                                value={editingComment.text}
                                                                                onChange={(e) => setEditingComment({ ...editingComment, text: e.target.value })}
                                                                                onKeyPress={(e) => e.key === 'Enter' && handleUpdateComment()}
                                                                                autoFocus
                                                                            />
                                                                            <div className="comment-edit-buttons">
                                                                                <button className="comment-edit-save" onClick={handleUpdateComment}>저장</button>
                                                                                <button className="comment-edit-cancel" onClick={handleCancelEditComment}>취소</button>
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
                                                            placeholder="댓글을 남겨보세요..."
                                                            value={commentText[item.id] || ''}
                                                            onChange={(e) => handleCommentChange(item.id, e.target.value)}
                                                            onKeyPress={(e) => e.key === 'Enter' && submitComment(item.id)}
                                                        />
                                                        <button className="comment-submit-btn" onClick={() => submitComment(item.id)}>등록</button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </React.Fragment>
                                );
                            })
                    ) : (
                        <div className="no-filter-results">
                            <p>선택한 기간에 해당하는 타임라인이 없습니다.</p>
                            <button className="reset-filter-btn" onClick={resetFilter}>전체 보기</button>
                        </div>
                    )}
                </div>
            </div>

            {/* Calendar Modal */}
            {isCalendarOpen && (
                <div className="calendar-modal-overlay" onClick={() => setIsCalendarOpen(false)}>
                    <div className="calendar-modal-content" onClick={(e) => e.stopPropagation()}>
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
                                {['일', '월', '화', '수', '목', '금', '토'].map(day => (
                                    <div key={day} className="weekday">{day}</div>
                                ))}
                            </div>
                        )}
                        <div className={`calendar-grid ${calendarView}`}>
                            {renderCalendar()}
                        </div>
                        <div className="calendar-modal-footer">
                            <button className="calendar-action-btn secondary" onClick={resetFilter}>초기화</button>
                            <button className="calendar-action-btn primary" onClick={() => setIsCalendarOpen(false)}>적용하기</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Modal */}
            {isEditModalOpen && editingItem && (
                <div className="edit-modal-overlay">
                    <div className="edit-modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="edit-modal-header">
                            <h2 className="edit-modal-title">게시글 수정</h2>
                            <button className="edit-modal-close-btn" onClick={closeEditModal}>
                                <X size={18} />
                            </button>
                        </div>
                        <div className="edit-modal-body">
                            <div className="edit-input-group">
                                <label>제목</label>
                                <input
                                    type="text"
                                    className="edit-title-input"
                                    value={editingItem.title}
                                    onChange={(e) => handleEditChange('title', e.target.value)}
                                    placeholder="제목을 입력하세요"
                                />
                            </div>
                            <div className="edit-input-group">
                                <label>주소</label>
                                <div className="edit-input-with-icon" onClick={() => handleAddressSearch('editing')}>
                                    <MapPin size={16} className="input-icon" />
                                    <input
                                        type="text"
                                        value={editingItem.address || ''}
                                        readOnly
                                        placeholder="주소 검색을 위해 클릭하세요"
                                    />
                                </div>
                            </div>
                            <div className="edit-row">
                                <div className="edit-input-group flex-1 clickable" ref={editDateRef}>
                                    <label>날짜</label>
                                    <input
                                        type="text"
                                        value={editingItem.date}
                                        readOnly
                                        onClick={() => {
                                            setIsEditDateCalendarOpen(!isEditDateCalendarOpen);
                                            setIsEditTimePickerOpen(false);
                                            setEditCalendarView('days');
                                        }}
                                    />
                                    {isEditDateCalendarOpen && (
                                        <div className="edit-picker-container date-picker">
                                            {renderEditCalendar()}
                                        </div>
                                    )}
                                </div>
                                <div className="edit-input-group flex-1 clickable" ref={editTimeRef}>
                                    <label>시간</label>
                                    <input
                                        type="text"
                                        value={editingItem.time}
                                        onChange={(e) => handleEditTimeChange(e.target.value)}
                                        onClick={() => { setIsEditTimePickerOpen(!isEditTimePickerOpen); setIsEditDateCalendarOpen(false); }}
                                        placeholder="00:00"
                                        maxLength={5}
                                    />
                                    {isEditTimePickerOpen && (
                                        <div className="edit-picker-container time-picker">
                                            {renderTimePicker()}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="edit-input-group">
                                <label>상세 내용</label>
                                <textarea
                                    name="description"
                                    value={editingItem.description}
                                    onChange={(e) => handleEditChange('description', e.target.value)}
                                    placeholder="상세 내용을 작성해 보세요."
                                />
                            </div>

                            <div className="edit-input-group">
                                <label>사진 관리 ({editingItem.images.length}/10)</label>
                                <div className="edit-image-list">
                                    {editingItem.images.map((img, idx) => (
                                        <div
                                            key={idx}
                                            className={`edit-image-item${draggingIndex === idx ? ' dragging' : dragOverIndex === idx ? ' drag-over' : ''}`}
                                            draggable
                                            onDragStart={(e) => handleImageDragStart(e, idx)}
                                            onDragOver={(e) => handleImageDragOver(e, idx)}
                                            onDragLeave={handleImageDragLeave}
                                            onDrop={(e) => handleImageDrop(e, idx)}
                                            onDragEnd={handleImageDragEnd}
                                        >
                                            <img src={img} alt="" draggable={false} />
                                            <button className="remove-image-btn" onClick={() => removeImage(idx)}>
                                                <X size={14} color="#FFF" />
                                            </button>
                                            <div className="drag-handle-indicator" />
                                        </div>
                                    ))}
                                    {editingItem.images.length < 10 && (
                                        <div className="edit-add-image-placeholder">
                                            <Plus size={24} />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="edit-modal-footer">
                            <button className="edit-action-btn secondary" onClick={closeEditModal}>취소</button>
                            <button className="edit-action-btn primary" onClick={handleSaveEdit}>저장하기</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Image Modal */}
            {isImgModalOpen && (
                <div className="image-modal-overlay" onClick={closeImgModal}>
                    <button className="modal-close-btn" onClick={closeImgModal}>
                        <X size={24} color="#FFF" />
                    </button>
                    <div
                        className="modal-content"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            className={`modal-nav-btn prev ${activeImageIndex === 0 ? 'hidden' : ''}`}
                            onClick={prevImage}
                            disabled={activeImageIndex === 0}
                        >
                            <ChevronLeft size={32} color="#FFF" />
                        </button>
                        <div
                            className="modal-image-container"
                            ref={modalScrollRef}
                            onScroll={handleImgModalScroll}
                        >
                            {modalImages.map((img, idx) => (
                                <div key={idx} className="modal-image-wrapper">
                                    <img src={img} alt={`확대 사진 ${idx + 1}`} className="modal-full-img" />
                                </div>
                            ))}
                        </div>
                        <button
                            className={`modal-nav-btn next ${activeImageIndex === modalImages.length - 1 ? 'hidden' : ''}`}
                            onClick={nextImage}
                            disabled={activeImageIndex === modalImages.length - 1}
                        >
                            <ChevronRight size={32} color="#FFF" />
                        </button>
                        {modalImages.length > 1 && (
                            <div className="modal-pagination">
                                {modalImages.map((_, idx) => (
                                    <div
                                        key={idx}
                                        className={`pagination-dot ${idx === activeImageIndex ? 'active' : ''}`}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Create Modal */}
            {isCreateModalOpen && (
                <div className="edit-modal-overlay">
                    <div className="edit-modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="edit-modal-header">
                            <h2 className="edit-modal-title">게시글 작성</h2>
                            <button className="edit-modal-close-btn" onClick={closeCreateModal}>
                                <X size={18} />
                            </button>
                        </div>
                        <div className="edit-modal-body">
                            <div className="edit-input-group">
                                <label>제목</label>
                                <input
                                    type="text"
                                    className="edit-title-input"
                                    value={newItem.title}
                                    onChange={(e) => handleEditChange('title', e.target.value)}
                                    placeholder="제목을 입력하세요"
                                />
                            </div>
                            <div className="edit-input-group">
                                <label>주소</label>
                                <div className="edit-input-with-icon" onClick={() => handleAddressSearch('new')}>
                                    <MapPin size={16} className="input-icon" />
                                    <input
                                        type="text"
                                        value={newItem.address || ''}
                                        readOnly
                                        placeholder="주소를 검색해 주세요"
                                    />
                                </div>
                            </div>
                            <div className="edit-row">
                                <div className="edit-input-group flex-1 clickable" ref={editDateRef}>
                                    <label>날짜</label>
                                    <input
                                        type="text"
                                        value={newItem.date}
                                        readOnly
                                        onClick={() => {
                                            setIsEditDateCalendarOpen(!isEditDateCalendarOpen);
                                            setIsEditTimePickerOpen(false);
                                            setEditCalendarView('days');
                                        }}
                                    />
                                    {isEditDateCalendarOpen && (
                                        <div className="edit-picker-container date-picker">
                                            {renderEditCalendar()}
                                        </div>
                                    )}
                                </div>
                                <div className="edit-input-group flex-1 clickable" ref={editTimeRef}>
                                    <label>시간</label>
                                    <input
                                        type="text"
                                        value={newItem.time}
                                        onChange={(e) => handleEditTimeChange(e.target.value)}
                                        onClick={() => { setIsEditTimePickerOpen(!isEditTimePickerOpen); setIsEditDateCalendarOpen(false); }}
                                        placeholder="00:00"
                                        maxLength={5}
                                    />
                                    {isEditTimePickerOpen && (
                                        <div className="edit-picker-container time-picker">
                                            {renderTimePicker()}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="edit-input-group">
                                <label>상세 내용</label>
                                <textarea
                                    name="description"
                                    value={newItem.description}
                                    onChange={(e) => handleEditChange('description', e.target.value)}
                                    placeholder="상세 내용을 작성해 주세요"
                                />
                            </div>

                            <div className="edit-input-group">
                                <label>사진 관리 ({newItem.images.length}/10)</label>
                                <div className="edit-image-list">
                                    {newItem.images.map((img, idx) => (
                                        <div
                                            key={idx}
                                            className={`edit-image-item${draggingIndex === idx ? ' dragging' : dragOverIndex === idx ? ' drag-over' : ''}`}
                                            draggable
                                            onDragStart={(e) => handleImageDragStart(e, idx)}
                                            onDragOver={(e) => handleImageDragOver(e, idx)}
                                            onDragLeave={handleImageDragLeave}
                                            onDrop={(e) => handleImageDrop(e, idx)}
                                            onDragEnd={handleImageDragEnd}
                                        >
                                            <img src={img} alt="" draggable={false} />
                                            <button className="remove-image-btn" onClick={() => removeImage(idx)}>
                                                <X size={14} color="#FFF" />
                                            </button>
                                            <div className="drag-handle-indicator" />
                                        </div>
                                    ))}
                                    {newItem.images.length < 10 && (
                                        <div className="edit-add-image-placeholder">
                                            <Plus size={24} />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="edit-modal-footer">
                            <button className="edit-action-btn secondary" onClick={closeCreateModal}>취소</button>
                            <button className="edit-action-btn primary" onClick={handleCreateSave}>저장하기</button>
                        </div>
                    </div>
                </div>
            )}
            {/* Delete Confirmation Modal */}
            {deleteConfirm && (
                <div className="delete-modal-overlay" onClick={cancelDeleteComment}>
                    <div className="delete-modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="delete-modal-header">
                            <h3 className="delete-modal-title">댓글 삭제</h3>
                        </div>
                        <div className="delete-modal-body">
                            <p className="delete-modal-message">댓글을 삭제하시겠습니까?</p>
                            <p className="delete-modal-sub">이 작업은 되돌릴 수 없습니다.</p>
                        </div>
                        <div className="delete-modal-footer">
                            <button className="delete-action-btn secondary" onClick={cancelDeleteComment}>취소</button>
                            <button className="delete-action-btn danger" onClick={performDeleteComment}>삭제하기</button>
                        </div>
                    </div>
                </div>
            )}
            {/* Post Delete Confirmation Modal */}
            {postToDelete && (
                <div className="delete-modal-overlay" onClick={cancelDeletePost}>
                    <div className="delete-modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="delete-modal-header">
                            <h3 className="delete-modal-title">게시글 삭제</h3>
                        </div>
                        <div className="delete-modal-body">
                            <p className="delete-modal-message">게시글을 삭제하시겠습니까?</p>
                            <p className="delete-modal-sub">이 작업은 되돌릴 수 없습니다.</p>
                        </div>
                        <div className="delete-modal-footer">
                            <button className="delete-action-btn secondary" onClick={cancelDeletePost}>취소</button>
                            <button className="delete-action-btn danger" onClick={confirmDeletePost}>삭제하기</button>
                        </div>
                    </div>
                </div>
            )}
            {/* Place Search Modal */}
            {isPlaceSearchOpen && (
                <div className="place-search-overlay" onClick={() => setIsPlaceSearchOpen(false)}>
                    <div className="place-search-content" onClick={(e) => e.stopPropagation()}>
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
                                    placeholder="장소나 주소를 입력하세요 (예: 강남역)"
                                    value={placeKeyword}
                                    onChange={(e) => setPlaceKeyword(e.target.value)}
                                    onKeyPress={(e) => e.key === 'Enter' && searchPlaces(placeKeyword)}
                                    autoFocus
                                />
                                <button className="place-search-btn" onClick={() => searchPlaces(placeKeyword)}>검색</button>
                            </div>
                            <div className="place-search-results">
                                {placeResults.length > 0 ? (
                                    placeResults.map((place, idx) => (
                                        <div key={idx} className="place-result-item" onClick={() => selectPlace(place)}>
                                            <div className="place-info-top">
                                                <span className="place-name">{place.place_name}</span>
                                                <span className="place-category">{place.category_name.split(' > ').pop()}</span>
                                            </div>
                                            <div className="place-address">{place.road_address_name || place.address_name}</div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="place-no-results">
                                        <p>검색 결과가 없습니다.</p>
                                        <span>장소명이나 주소로 검색해 보세요!</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div >
    );
};

export default TimelinePage;
