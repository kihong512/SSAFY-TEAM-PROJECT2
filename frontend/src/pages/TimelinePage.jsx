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

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalImages, setModalImages] = useState([]);
    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const modalScrollRef = useRef(null);

    const handleBack = () => {
        navigate(-1);
    };

    const openModal = (images, index) => {
        setModalImages(images);
        setActiveImageIndex(index);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
    };

    const handleModalScroll = () => {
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
        if (isModalOpen && modalScrollRef.current) {
            const itemWidth = modalScrollRef.current.clientWidth;
            modalScrollRef.current.scrollLeft = activeImageIndex * itemWidth;
        }
    }, [isModalOpen]);

    React.useEffect(() => {
        const handleKeyDown = (e) => {
            if (!isModalOpen) return;

            if (e.key === 'ArrowRight') {
                nextImage();
            } else if (e.key === 'ArrowLeft') {
                prevImage();
            } else if (e.key === 'Escape') {
                closeModal();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isModalOpen, activeImageIndex, modalImages.length]);

    const timelineData = [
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

    // Grouping logic for rendering
    let lastDate = null;

    return (
        <div className="timeline-page">
            {/* Desktop-only fixed top bar for social actions */}
            <header className="detail-header desktop-only-flex">
                <div className="header-actions">
                    <button className="icon-btn-sm"><Bell size={20} /></button>
                    <button className="icon-btn-sm"><Menu size={20} /></button>
                </div>
            </header>

            {/* Timeline navigation header - sticky on both but structure matches GroupDetailPage on mobile */}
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

                {/* Mobile-only social actions (Pencil, Bell, Menu) to match GroupDetailPage mobile layout */}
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
                    {timelineData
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
                                            <p className="summary-date">{item.date}</p>
                                            <p className="summary-text">{item.summaryText}</p>
                                            <img src={timelinePink} alt="" className="summary-deco-right" />
                                        </div>
                                    )}
                                    <div className="timeline-item">
                                        <div className="timeline-line-container">
                                            <div className="timeline-dot-wrapper">
                                                <div className="timeline-dot"></div>
                                            </div>
                                            {/* Fix line connectivity: only show line if NOT the last item in the WHOLE sorted list */}
                                            {index !== timelineData.length - 1 && <div className="timeline-line"></div>}
                                            {index === timelineData.length - 1 && <div className="timeline-line flex-rest"></div>}
                                        </div>
                                        <div className="timeline-card">
                                            <div className="timeline-card-image-area">
                                                {item.images && item.images.length > 0 ? (
                                                    <div className="timeline-image-scroll">
                                                        <div className="timeline-image-wrapper first-image">
                                                            <img
                                                                src={item.images[0]}
                                                                alt="타임라인 대표 사진"
                                                                className="timeline-gallery-img main-image"
                                                                onClick={() => openModal(item.images, 0)}
                                                            />
                                                            {item.images.length > 1 && (
                                                                <div className="image-count-badge">
                                                                    +{item.images.length - 1}
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Other images for desktop/tablet but hidden on mobile via CSS */}
                                                        {item.images.slice(1, 10).map((imgUrl, imgIndex) => (
                                                            <div key={imgIndex + 1} className="timeline-image-wrapper desktop-only-flex">
                                                                <img
                                                                    src={imgUrl}
                                                                    alt={`타임라인 사진 ${imgIndex + 2}`}
                                                                    className="timeline-gallery-img"
                                                                    onClick={() => openModal(item.images, imgIndex + 1)}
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
                                                    <div className="heart-container" title="좋아요">
                                                        <input type="checkbox" className="checkbox" id={`heart-${item.id}`} />
                                                        <div className="svg-container">
                                                            <svg viewBox="0 0 24 24" className="svg-outline" xmlns="http://www.w3.org/2000/svg">
                                                                <path d="M17.5,1.917a6.4,6.4,0,0,0-5.5,3.3,6.4,6.4,0,0,0-5.5-3.3A6.8,6.8,0,0,0,0,8.967c0,4.547,4.786,9.513,8.8,12.88a4.974,4.974,0,0,0,6.4,0C19.214,18.48,24,13.514,24,8.967A6.8,6.8,0,0,0,17.5,1.917Zm-3.585,18.4a2.973,2.973,0,0,1-3.83,0C4.947,16.006,2,11.87,2,8.967a4.8,4.8,0,0,1,4.5-5.05,4.8,4.8,0,0,1,4.5,3.05,2,2,0,0,0,3.8,0,4.8,4.8,0,0,1,4.5-3.05,4.8,4.8,0,0,1,4.5,5.05C22,11.87,19.053,16.006,13.915,20.317Z">
                                                                </path>
                                                            </svg>
                                                            <svg viewBox="0 0 24 24" className="svg-filled" xmlns="http://www.w3.org/2000/svg">
                                                                <path d="M17.5,1.917a6.4,6.4,0,0,0-5.5,3.3,6.4,6.4,0,0,0-5.5-3.3A6.8,6.8,0,0,0,0,8.967c0,4.547,4.786,9.513,8.8,12.88a4.974,4.974,0,0,0,6.4,0C19.214,18.48,24,13.514,24,8.967A6.8,6.8,0,0,0,17.5,1.917Z">
                                                                </path>
                                                            </svg>
                                                            <svg className="svg-celebrate" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                                                                <polygon points="10,10 20,20"></polygon>
                                                                <polygon points="10,50 20,50"></polygon>
                                                                <polygon points="10,90 20,80"></polygon>
                                                                <polygon points="50,90 50,80"></polygon>
                                                                <polygon points="90,90 80,80"></polygon>
                                                                <polygon points="90,50 80,50"></polygon>
                                                                <polygon points="90,10 80,20"></polygon>
                                                                <polygon points="50,10 50,20"></polygon>
                                                            </svg>
                                                        </div>
                                                    </div>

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
                        })}
                </div>
            </div>

            {/* Image Modal */}
            {isModalOpen && (
                <div className="image-modal-overlay" onClick={closeModal}>
                    <button className="modal-close-btn" onClick={closeModal}>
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
                            onScroll={handleModalScroll}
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
