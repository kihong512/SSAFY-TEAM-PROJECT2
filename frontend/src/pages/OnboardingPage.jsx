import React, { useEffect, useState, useRef } from 'react';
import { ArrowRight, BookOpen, CalendarDays, Coins, LayoutGrid, Sparkles, Navigation, Clock, MapPin, Camera, Users, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import cafeImage from '../assets/cafe-image.jpg';
import logoHorizontal from '../assets/logo_horizontal.png';
import timelineBlue from '../assets/timeline_blue.png';
import './OnboardingPage.css';

const OnboardingPage = () => {
    const navigate = useNavigate();
    const [scrolled, setScrolled] = useState(false);
    const observerRef = useRef(null);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 50);
        };
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        observerRef.current = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                }
            });
        }, { threshold: 0.1 });

        document.querySelectorAll('.animate-on-scroll').forEach(el => {
            observerRef.current.observe(el);
        });

        return () => observerRef.current?.disconnect();
    }, []);

    const scrollTo = (id) => {
        const el = document.getElementById(id);
        if (el) {
            const yOffset = -80;
            const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
            window.scrollTo({ top: y, behavior: 'smooth' });
        }
    };

    return (
        <div className="landing-premium">
            {/* Header */}
            <header className={`landing-header ${scrolled ? 'scrolled' : ''}`}>
                <div className="landing-container header-inner">
                    <button className="logo-btn" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                        <img src={logoHorizontal} alt="Ttomodachi Logo" className="brand-logo" />
                    </button>
                    <nav className="header-nav">
                        <button onClick={() => scrollTo('features')} className="nav-link">특징</button>
                        <button onClick={() => scrollTo('experience')} className="nav-link">경험</button>
                    </nav>
                    <div className="header-actions">
                        <Button className="nav-login-btn" size="sm" onClick={() => navigate('/login')}>
                            로그인
                        </Button>
                    </div>
                </div>
            </header>

            <main>
                {/* Hero Section */}
                <section className="hero-section">
                    <div className="landing-container hero-container">
                        <div className="hero-content">
                            <div className="badge animate-on-scroll">
                                <Sparkles size={14} /> <span>정산의 새로운 기준</span>
                            </div>
                            <h1 className="hero-title animate-on-scroll delay-1">
                                영수증 숫자가 아닌,<br />
                                <strong>우리의 추억</strong>을 나눕니다.
                            </h1>
                            <p className="hero-subtitle animate-on-scroll delay-2">
                                또모다치는 여행, 모임에서의 지출을 가장 아름답고 투명하게 기록하는 서비스입니다.<br />
                                단순히 누가 얼마를 냈는지 계산하는 것을 넘어, 그날의 감정과 장면을 타임라인으로 영원히 보존하세요.
                            </p>
                            <div className="hero-actions animate-on-scroll delay-3">
                                <Button size="lg" className="btn-start" onClick={() => navigate('/login')}>
                                    무료로 시작하기 <ArrowRight size={18} />
                                </Button>
                                <Button size="lg" variant="ghost" className="btn-ghost-dark" onClick={() => scrollTo('features')}>
                                    더 알아보기
                                </Button>
                            </div>
                        </div>

                        {/* Hero Visual Mockup */}
                        <div className="hero-visual animate-on-scroll delay-4">
                            <div className="mockup-card">
                                <div className="mockup-header">
                                    <div className="mockup-title">
                                        <CalendarDays size={16} /> <span>4월 부산 여행</span>
                                    </div>
                                    <div className="mockup-users">
                                        <div className="avatar bg-blue">JW</div>
                                        <div className="avatar bg-orange">SY</div>
                                        <div className="avatar bg-green">DH</div>
                                    </div>
                                </div>

                                <div className="mockup-body">
                                    <div className="transaction-item">
                                        <div className="t-icon bg-light-green"><Navigation size={16} /></div>
                                        <div className="t-info">
                                            <strong>서울역 만남</strong>
                                            <span>오전 09:20</span>
                                        </div>
                                        <div className="t-amount">일정 시작</div>
                                    </div>
                                    <div className="transaction-item">
                                        <div className="t-icon bg-light-orange"><Clock size={16} /></div>
                                        <div className="t-info">
                                            <strong>오션뷰 카페</strong>
                                            <span>오후 02:30</span>
                                        </div>
                                        <div className="t-amount negative">-24,500원</div>
                                    </div>

                                    <div className="mockup-photo-card">
                                        <img src={cafeImage} alt="Cafe" />
                                        <div className="photo-caption">
                                            <p>여행의 첫 커피! 날씨가 완벽했다 ☀️</p>
                                        </div>
                                    </div>

                                    <div className="transaction-item">
                                        <div className="t-icon bg-light-gray"><MapPin size={16} /></div>
                                        <div className="t-info">
                                            <strong>광안리 해산물 파티</strong>
                                            <span>오후 07:10</span>
                                        </div>
                                        <div className="t-amount negative">-78,000원</div>
                                    </div>
                                </div>
                            </div>
                            {/* Decorative blur elements for depth */}
                            <div className="decorator-blur blur-green"></div>
                            <div className="decorator-blur blur-orange"></div>
                        </div>
                    </div>
                </section>

                {/* Features Bento Box Section */}
                <section id="features" className="features-section">
                    <div className="landing-container">
                        <div className="section-header animate-on-scroll">
                            <h2>어떤 모임이든 완벽하게.</h2>
                            <p>복잡한 계산은 또모다치에게 맡기고, 당신은 이 순간에만 집중하세요.</p>
                        </div>

                        <div className="bento-grid">
                            <div className="bento-card col-span-2 animate-on-scroll">
                                <div className="bento-content">
                                    <div className="bento-icon"><Coins size={28} /></div>
                                    <h3>누가, 얼마를, 어디서<br />썼는지 한눈에.</h3>
                                    <p>실시간으로 동기화되는 장부. 1원 단위까지 정확하고 투명하게 공동 경비를 관리할 수 있습니다.</p>
                                </div>
                                <div className="bento-visual">
                                    <div className="mini-chart">
                                        <div className="bar" style={{ height: '80%' }}></div>
                                        <div className="bar" style={{ height: '40%' }}></div>
                                        <div className="bar highlight" style={{ height: '100%' }}></div>
                                        <div className="bar" style={{ height: '60%' }}></div>
                                    </div>
                                </div>
                            </div>

                            <div className="bento-card animate-on-scroll delay-1">
                                <div className="bento-content">
                                    <div className="bento-icon"><LayoutGrid size={28} /></div>
                                    <h3>가벼운 시작</h3>
                                    <p>앱 설치 없이 웹에서 바로 개설하고 친구들을 초대하세요. 카카오톡으로 링크만 보내면 됩니다.</p>
                                </div>
                            </div>

                            <div className="bento-card animate-on-scroll delay-2">
                                <div className="bento-content">
                                    <div className="bento-icon"><Camera size={28} /></div>
                                    <h3>기록장 기능</h3>
                                    <p>결제와 동시에 사진과 메모를 첨부할 수 있습니다. 지출 내역이 곧 우리의 추억 다이어리가 됩니다.</p>
                                </div>
                            </div>

                            <div className="bento-card col-span-2 bg-dark animate-on-scroll delay-3">
                                <div className="bento-content">
                                    <div className="bento-icon"><Users size={28} /></div>
                                    <h3>어떤 정산 방식도 유연하게 지원합니다.</h3>
                                    <p>1/n 정산부터, 특정 인원 제외, 개별 금액 지정까지. 복잡한 상황도 깔끔하게 해결합니다.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Experience Showcase */}
                <section id="experience" className="experience-section">
                    <div className="landing-container">
                        <div className="experience-wrapper">
                            <div className="exp-text animate-on-scroll">
                                <span className="overline">TIMELINE ARCHIVE</span>
                                <h2>정산이 끝나도<br />사라지지 않는 기록.</h2>
                                <p>대부분의 정산 앱은 송금이 끝나면 앱을 삭제하거나 방을 나갑니다. 하지만 또모다치는 모임이 끝난 후에도 언제든 다시 꺼내볼 수 있는 우리의 앨범으로 남습니다.</p>

                                <ul className="feature-list">
                                    <li><strong>영원한 아카이브</strong>: 종료된 모임도 언제든 조회 가능</li>
                                    <li><strong>타임라인 뷰</strong>: 시간순으로 정리된 지출과 사진</li>
                                    <li><strong>손쉬운 공유</strong>: 아름답게 요약된 여행 리포트 제공</li>
                                </ul>
                            </div>

                            <div className="exp-visual animate-on-scroll delay-2">
                                <div className="browser-mockup">
                                    <div className="browser-header">
                                        <div className="dot"></div><div className="dot"></div><div className="dot"></div>
                                    </div>
                                    <img src={timelineBlue} alt="Ttomodachi Timeline Interface" className="interface-img" />
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* CTA / Footer */}
                <section className="cta-section animate-on-scroll">
                    <div className="landing-container">
                        <div className="cta-box">
                            <h2>이제 완벽한 모임을<br />시작해 볼까요?</h2>
                            <p>단 3초면 충분합니다. 소셜 계정으로 지금 바로 경험해보세요.</p>
                            <Button size="lg" className="btn-cta" onClick={() => navigate('/login')}>
                                지금 시작하기 <ChevronRight size={18} />
                            </Button>
                        </div>
                    </div>
                </section>
            </main>

            <footer className="landing-footer">
                <div className="landing-container footer-content">
                    <img src={logoHorizontal} alt="Ttomodachi Logo" className="footer-logo" />
                    <p className="copyright">© 2026 Ttomodachi. All rights reserved. SSAFY S14 P21 B107.</p>
                </div>
            </footer>
        </div>
    );
};

export default OnboardingPage;
