import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import './OnboardingPage.css';
import characterStanding from '../assets/character-standing.png';

const OnboardingPage = () => {
    const navigate = useNavigate();
    const [currentSlide, setCurrentSlide] = useState(0);

    const slides = [
        {
            title: '또모다치와 함께',
            description: '쉽고 편하게 모임 회비를 관리하세요.',
            color: '#EAF4EF',
            imgColor: 'var(--color-primary-light)'
        },
        {
            title: '투명한 소비 내역',
            description: '누가 먼저 냈는지, 어떻게 썼는지 한눈에 확인!',
            color: '#FCF3EA',
            imgColor: 'var(--color-secondary-light)'
        },
        {
            title: '번거로운 N빵은 이제 그만',
            description: '터치 한 번으로 쉽게 정산하고 알림을 보내보세요.',
            color: '#EDF5FC',
            imgColor: '#80B3FF'
        }
    ];

    const handleNext = () => {
        if (currentSlide < slides.length - 1) {
            setCurrentSlide(currentSlide + 1);
        } else {
            navigate('/login');
        }
    };

    return (
        <div className="onboarding-container" style={{ backgroundColor: slides[currentSlide].color }}>
            <div className="onboarding-content">
                <div className="onboarding-image-placeholder" style={{ backgroundColor: slides[currentSlide].imgColor }}>
                    <img src={characterStanding} alt="Ttomodachi Character" style={{ width: '80%', height: '80%', objectFit: 'contain' }} />
                </div>

                <div className="onboarding-text">
                    <h1 className="onboarding-title">{slides[currentSlide].title}</h1>
                    <p className="onboarding-desc">{slides[currentSlide].description}</p>
                </div>

                <div className="onboarding-indicators">
                    {slides.map((_, idx) => (
                        <div
                            key={idx}
                            className={`indicator ${idx === currentSlide ? 'active' : ''}`}
                        />
                    ))}
                </div>
            </div>

            <div className="onboarding-footer">
                {currentSlide === slides.length - 1 ? (
                    <Button fullWidth size="lg" onClick={handleNext}>
                        시작하기
                    </Button>
                ) : (
                    <div className="onboarding-actions">
                        <Button variant="ghost" onClick={() => navigate('/login')}>건너뛰기</Button>
                        <Button onClick={handleNext}>다음</Button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default OnboardingPage;
