import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import cameraSvg from '../assets/camera.svg';
import './TimelinePage.css';

const TimelinePage = () => {
    const navigate = useNavigate();

    const handleBack = () => {
        navigate(-1);
    };

    const timelineData = [
        {
            id: 1,
            imageIcon: cameraSvg,
            imageText: '사진으로 추억을 공유해 보세요.',
            iconUrl: '☕',
            title: '해운대 카페',
            time: '14:30',
            category: '카페',
            amount: '-₩32,500',
            description: '"바다가 보이는 예쁜 카페"'
        },
        {
            id: 2,
            imageIcon: cameraSvg,
            imageText: '사진으로 추억을 공유해 보세요.',
            iconUrl: '⛽',
            title: '드라이브 주유소',
            time: '16:00',
            category: '교통',
            amount: '-₩50,000',
            description: '"해안 도로 드라이브"'
        },
        {
            id: 3,
            imageIcon: cameraSvg,
            imageText: '사진으로 추억을 공유해 보세요.',
            iconUrl: '🍰',
            title: '서면카페',
            time: '18:00',
            category: '카페',
            amount: '-₩18,000',
            description: '"서면역에서 또모다치 모임"'
        }
    ];

    return (
        <div className="timeline-page">
            <header className="timeline-header">
                <button className="back-btn" onClick={handleBack}>
                    <ArrowLeft size={24} />
                </button>
                <h1 className="header-title">한강 나들이 타임라인</h1>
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
                                <div className="timeline-card-image">
                                    <img src={item.imageIcon} alt="camera" className="image-icon" />
                                    <p className="image-text">{item.imageText}</p>
                                </div>
                                <div className="timeline-card-info">
                                    <div className="info-main">
                                        <div className="info-left">
                                            <div className="info-icon">{item.iconUrl}</div>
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
