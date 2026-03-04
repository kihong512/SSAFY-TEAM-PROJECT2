import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, MessageSquare, Menu } from 'lucide-react';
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
import './TimelinePage.css';

const TimelinePage = () => {
    const navigate = useNavigate();

    const handleBack = () => {
        navigate(-1);
    };

    const timelineData = [
        {
            id: 1,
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
            images: [img5, img6, img7, img8, img9, img10],
            imageIcon: cameraSvg,
            imageText: '사진 업로드 하기',
            iconUrl: '🍰',
            title: '서면카페',
            time: '18:00',
            category: '카페',
            amount: '-₩18,000',
            description: '서면역에서 또모다치 모임'
        }
    ];

    return (
        <div className="timeline-page">
            <header className="timeline-header">
                <div className="timeline-header-left">
                    <button className="back-btn" onClick={handleBack}>
                        <ArrowLeft size={24} />
                    </button>
                    <div className="title-group">
                        <h1 className="header-title">한강 나들이 타임라인</h1>
                        <button className="timeline-edit-btn">
                            <img src={pencilSvg} alt="edit" className="pencil-icon" />
                        </button>
                    </div>
                </div>
                <div className="header-actions">
                    <button className="icon-btn-sm"><Bell size={20} /></button>
                    <button className="icon-btn-sm"><MessageSquare size={20} /></button>
                    <button className="icon-btn-sm"><Menu size={20} /></button>
                </div>
            </header>

            <div className="timeline-content">
                <div className="timeline-summary">
                    <p className="summary-date">2026.07.25</p>
                    <p className="summary-text">또모다치 여름 바다 여행</p>
                </div>

                <div className="timeline-list">
                    {timelineData.map((item, index) => (
                        <div key={item.id} className="timeline-item">
                            <div className="timeline-line-container">
                                <div className="timeline-dot-wrapper">
                                    <div className="timeline-dot"></div>
                                </div>
                                {index !== timelineData.length - 1 && <div className="timeline-line"></div>}
                                {index === timelineData.length - 1 && <div className="timeline-line flex-rest"></div>}
                            </div>
                            <div className="timeline-card">
                                <div className="timeline-card-image-area">
                                    {item.images && item.images.length > 0 ? (
                                        <div className="timeline-image-scroll">
                                            {item.images.slice(0, 10).map((imgUrl, imgIndex) => (
                                                <img
                                                    key={imgIndex}
                                                    src={imgUrl}
                                                    alt={`타임라인 사진 ${imgIndex + 1}`}
                                                    className="timeline-gallery-img"
                                                />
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
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default TimelinePage;
