import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, Menu, X, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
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
    const navigate = useNavigate();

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
            category: '카페',
            amount: '-₩32,500',
            description: '바다가 보이는 예쁜 카페'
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
            category: '교통',
            amount: '-₩50,000',
            description: '"해안 도로 드라이브"'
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
            category: '카페',
            amount: '-₩18,000',
            description: '서면역에서 또모다치 모임'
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
            category: '여행',
            amount: '-₩15,000',
            description: '여행 마지막 날, 광안리에서 보낸 즐거운 시간'
        }
    ];

    const [timelineData, setTimelineData] = useState(initialTimelineData);

    const handleBack = () => {
        navigate(-1);
    };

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
        setIsEditModalOpen(true);
    };

    const closeEditModal = () => {
        setIsEditModalOpen(false);
        setEditingItem(null);
    };

    const handleEditChange = (field, value) => {
        setEditingItem(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handleSaveEdit = () => {
        setTimelineData(prev => prev.map(item =>
            item.id === editingItem.id ? editingItem : item
        ));
        closeEditModal();
    };

    const removeImage = (index) => {
        setEditingItem(prev => ({
            ...prev,
            images: prev.images.filter((_, i) => i !== index)
        }));
    };

    // Grouping logic for rendering
    let lastDate = null;

    return (
        <div className="timeline-page">
            <header className="detail-header desktop-only-flex">
                <div className="header-actions">
                    <button className="icon-btn-sm"><Bell size={20} /></button>
                    <button className="icon-btn-sm"><Menu size={20} /></button>
                </div>
            </header>

            <header className="timeline-header">
                <div className="timeline-header-left">
                    <div className="title-group">
                        <h1 className="header-title">
                            <span className="header-title-text">한강 나들이 모임</span>
                            <ChevronDown size={24} />
                        </h1>
                        <button className="timeline-edit-btn desktop-only-flex">
                            <img src={pencilSvg} alt="edit" className="pencil-icon" />
                        </button>
                    </div>
                </div>

                <div className="header-actions mobile-only-flex">
                    <button className="icon-btn-sm">
                        <img src={pencilSvg} alt="edit" className="pencil-icon" style={{ width: '1.2rem', height: '1.2rem' }} />
                    </button>
                    <button className="icon-btn-sm"><Bell size={20} /></button>
                    <button className="icon-btn-sm"><Menu size={20} /></button>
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
                            .map((item, index) => {
                                const isNewDate = item.date !== lastDate;
                                lastDate = item.date;

                                return (
                                    <React.Fragment key={item.id}>
                                        {isNewDate && (
                                            <div className="timeline-summary">
                                                <img src={timelineBlue} alt="" className="summary-deco-left" />
                                                <div className="summary-date-row" title="날짜 필터" onClick={() => { setIsCalendarOpen(true); setCalendarView('days'); }}>
                                                    <p className="summary-date">{item.date}</p>
                                                    <div className="calendar-container">
                                                        <div className="svg-container">
                                                            <svg viewBox="0 0 24 24" className="svg-outline" xmlns="http://www.w3.org/2000/svg">
                                                                <path d="M19 4H5C3.89 4 3 4.9 3 6V20C3 21.1 3.89 22 5 22H19C20.1 22 21 21.1 21 20V6C21 4.9 20.1 4 19 4ZM19 20H5V10H19V20ZM19 8H5V6H19V8ZM7 12H9V14H7V12ZM11 12H13V14H11V12ZM15 12H17V14H15V12ZM7 16H9V18H7V16ZM11 16H13V18H11V16ZM15 16H17V18H15V16Z"></path>
                                                            </svg>
                                                        </div>
                                                    </div>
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
                                                    <div className="edit-post-container" title="게시글 수정" onClick={(e) => openEditModal(e, item)}>
                                                        <button className="action-btn"></button>
                                                        <div className="svg-container">
                                                            <svg viewBox="0 0 24 24" className="svg-outline" xmlns="http://www.w3.org/2000/svg">
                                                                <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
                                                            </svg>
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
                                                                <h3 className="info-title">{item.title}</h3>
                                                                <p className="info-meta">{item.time} · {item.category}</p>
                                                            </div>
                                                        </div>
                                                        <div className="info-right">
                                                            <span className="info-amount">{item.amount}</span>
                                                        </div>
                                                    </div>
                                                    {item.description && (
                                                        <p className="info-description">{item.description}</p>
                                                    )}
                                                    <div className="timeline-card-actions">
                                                        <div className="comment-container" title="댓글">
                                                            <button className="action-btn" id={`comment-${item.id}`}></button>
                                                            <div className="svg-container">
                                                                <svg viewBox="0 0 24 24" className="svg-outline" xmlns="http://www.w3.org/2000/svg">
                                                                    <path d="M12 2C6.48 2 2 6.48 2 12C2 13.59 2.38 15.09 3.06 16.42L2 22L7.58 20.94C8.91 21.62 10.41 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM12 20C10.67 20 9.42 19.66 8.33 19.06L5.34 19.63L5.91 16.67C5.31 15.58 5 14.33 5 13C5 8.58 8.58 5 13 5C17.42 5 21 8.58 21 13C21 17.42 17.42 21 13 21H12Z">
                                                                    </path>
                                                                </svg>
                                                            </div>
                                                        </div>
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
                <div className="edit-modal-overlay" onClick={closeEditModal}>
                    <div className="edit-modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="edit-modal-header">
                            <h2 className="edit-modal-title">게시글 수정</h2>
                            <button className="edit-modal-close-btn" onClick={closeEditModal}>
                                <X size={24} />
                            </button>
                        </div>
                        <div className="edit-modal-body">
                            <div className="edit-input-group">
                                <label>제목</label>
                                <input
                                    type="text"
                                    value={editingItem.title}
                                    onChange={(e) => handleEditChange('title', e.target.value)}
                                    placeholder="제목을 입력하세요"
                                />
                            </div>
                            <div className="edit-row">
                                <div className="edit-input-group flex-1">
                                    <label>날짜</label>
                                    <input
                                        type="text"
                                        value={editingItem.date}
                                        onChange={(e) => handleEditChange('date', e.target.value)}
                                        placeholder="YYYY.MM.DD"
                                    />
                                </div>
                                <div className="edit-input-group flex-1">
                                    <label>시간</label>
                                    <input
                                        type="text"
                                        value={editingItem.time}
                                        onChange={(e) => handleEditChange('time', e.target.value)}
                                        placeholder="HH:MM"
                                    />
                                </div>
                            </div>
                            <div className="edit-input-group">
                                <label>상세 내용</label>
                                <textarea
                                    value={editingItem.description}
                                    onChange={(e) => handleEditChange('description', e.target.value)}
                                    placeholder="내용을 입력하세요"
                                    rows={4}
                                />
                            </div>
                            <div className="edit-input-group">
                                <label>사진 관리 ({editingItem.images.length}/10)</label>
                                <div className="edit-image-list">
                                    {editingItem.images.map((img, idx) => (
                                        <div key={idx} className="edit-image-item">
                                            <img src={img} alt="" />
                                            <button className="remove-image-btn" onClick={() => removeImage(idx)}>
                                                <X size={14} color="#FFF" />
                                            </button>
                                        </div>
                                    ))}
                                    {editingItem.images.length < 10 && (
                                        <div className="edit-add-image-placeholder">
                                            <img src={plusSvg} alt="add" />
                                            <span>추가</span>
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
        </div>
    );
};

export default TimelinePage;
