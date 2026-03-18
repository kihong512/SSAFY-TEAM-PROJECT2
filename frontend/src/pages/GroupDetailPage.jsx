import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';

import { ChevronDown, MapPin, Receipt, ArrowRight, Plus } from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';

import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Avatar from '../components/ui/Avatar';
import './GroupDetailPage.css';
import characterSitting from '../assets/character-sitting.png';
import characterStanding from '../assets/character-standing.png';
import cafeImage from '../assets/cafe-image.jpg';
import landscape5 from '../assets/풍경5.jpg';
import landscape2 from '../assets/풍경2.jpg';

const GroupDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const mapRef = useRef(null);


    useEffect(() => {
        // Kakao Map Load (index.html에서 SDK 로드 보장됨)
        if (window.kakao && window.kakao.maps) {
            window.kakao.maps.load(() => {
                if (mapRef.current) {
                    const options = {
                        center: new window.kakao.maps.LatLng(37.5283169, 126.9336581), // 한강 공원 좌표 예시
                        level: 3 // 확대 레벨
                    };
                    const map = new window.kakao.maps.Map(mapRef.current, options);

                    // 마커 표시
                    const markerPosition = new window.kakao.maps.LatLng(37.5283169, 126.9336581);
                    const marker = new window.kakao.maps.Marker({
                        position: markerPosition
                    });
                    marker.setMap(map);
                }
            });
        }
    }, []);

    // 최상단에 항상 고정되는 하얀색 헤더 (모바일 전용)
    const renderStickyHeader = () => {
        return (
            <div className="dynamic-sticky-header visible">
                <div className="header-title" style={{ margin: 0, fontSize: '1.1rem', color: 'white' }}>
                    한강 나들이 모임 <ChevronDown size={20} color="white" />
                </div>
                <div className="header-actions">
                    <NotificationDropdown iconColor="white" />
                    <GroupContextMenu iconColor="white" groupId={id} groupName="한강 나들이 모임" />
                </div>
            </div>
        );
    };

    return (
        <div className="group-detail-page">
            {/* Header (Desktop Only) */}
            <header className="detail-header desktop-only-flex">
                <div className="header-actions">
                    <NotificationDropdown />
                    <GroupContextMenu groupId={id} groupName="한강 나들이 모임" />
                </div>
            </header>

            {/* Dynamic Sticky Header (Mobile) */}
            {renderStickyHeader()}

            <div className="dashboard-grid">
                {/* Main Balance Card */}
                <section className="dashboard-main-card">
                    <div className="card-top-info" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div className="card-title-area">
                            <div className="header-title desktop-only" style={{ margin: 0, color: 'white', textShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                                한강 나들이 모임 <ChevronDown size={24} color="white" />
                            </div>
                            <div className="group-account-number">
                                싸피은행 123-456-789012
                            </div>
                            <span className="info-badge">다음 회비 납부 D-12</span>
                        </div>
                        {/* Mobile & Desktop Actions in Card */}
                        {/* <div className="card-top-actions">
                            <button className="icon-btn-sm card-icon-btn"><Bell size={20} /></button>
                            <button className="icon-btn-sm card-icon-btn"><Menu size={20} /></button>
                        </div> */}
                    </div>

                    <div className="balance-info">
                        <div className="balance-label">모임 잔액</div>
                        <div className="balance-amount">
                            <span className="currency">₩</span>284,500
                        </div>
                        <div className="monthly-fee">이번 달 회비 ₩50,000/인</div>
                    </div>

                    <div className="card-illustration">
                        <img className='character-standing' src={characterStanding} alt="캐릭터" />
                    </div>
                </section>

                {/* Scrollable Wrapper for Mobile Overlap Effect */}
                <div className="scrollable-widgets-wrapper">
                    {/* Payment Status */}
                    <Card className="dashboard-widget payment-widget">
                        <div className="widget-header payment-widget-header">
                            <h3>이번 달 납부 현황</h3>
                            <Link to={`/billing?groupId=${id}`} className="text-btn">
                                납부 현황 보기 <ArrowRight size={16} />
                            </Link>
                        </div>

                        {/* Desktop/Tablet: Circular Progress */}
                        <div className="circular-progress-container desktop-only">
                            <svg className="circular-chart" viewBox="0 0 36 36">
                                <path className="circle-bg"
                                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                />
                                <path className="circle"
                                    strokeDasharray="80, 100"
                                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                />
                            </svg>
                            <div className="circular-progress-text">
                                <strong>4/5</strong>
                                <span>납부완료</span>
                            </div>
                        </div>

                        {/* Mobile: Bar Progress & Horizontal Avatars */}
                        {/* Mobile: Bar Progress & Horizontal Avatars */}
                        <div className="mobile-payment-widget mobile-only">
                            <div className="bar-progress-container">
                                <div className="bar-progress-track">
                                    <div className="bar-progress-fill" style={{ width: '80%' }}></div>
                                </div>
                                <div className="bar-progress-stats">
                                    <span className="paid-count"><strong>4/5</strong>명 납부완료</span>
                                    <span className="paid-percentage">80%</span>
                                </div>
                            </div>
                            <div className="horizontal-member-list">
                                <div className="horizontal-member-item">
                                    <Avatar size="md" />
                                    <span>김하은</span>
                                </div>
                                <div className="horizontal-member-item">
                                    <Avatar size="md" />
                                    <span>박준서</span>
                                </div>
                                <div className="horizontal-member-item">
                                    <Avatar size="md" />
                                    <span>이서연</span>
                                </div>
                                <div className="horizontal-member-item">
                                    <Avatar size="md" />
                                    <span>정다은</span>
                                </div>
                                <div className="horizontal-member-item">
                                    <Avatar size="md" className="unpaid-avatar" />
                                    <span className="unpaid-name">최민호</span>
                                </div>
                            </div>
                        </div>

                        {/* Desktop: Vertical Member List */}
                        <div className="vertical-member-list desktop-only-flex">
                            <div className="vertical-member-item">
                                <div className="payment-member-info">
                                    <Avatar size="sm" /><span>김하은</span>
                                </div>
                                <span className="status-pill status-success">완료</span>
                            </div>
                            <div className="vertical-member-item">
                                <div className="payment-member-info">
                                    <Avatar size="sm" /><span>박준서</span>
                                </div>
                                <span className="status-pill status-success">완료</span>
                            </div>
                            <div className="vertical-member-item">
                                <div className="payment-member-info">
                                    <Avatar size="sm" /><span>이서연</span>
                                </div>
                                <span className="status-pill status-success">완료</span>
                            </div>
                            <div className="vertical-member-item">
                                <div className="payment-member-info">
                                    <Avatar size="sm" /><span>정다은</span>
                                </div>
                                <span className="status-pill status-success">완료</span>
                            </div>
                            <div className="vertical-member-item">
                                <div className="payment-member-info">
                                    <Avatar size="sm" className="unpaid-avatar" /><span>최민호 <span className="unpaid-dots">.....</span></span>
                                </div>
                                <span className="status-pill status-danger">미납 <ArrowRight size={12} /></span>
                            </div>
                        </div>

                        <div className="payment-footer-action desktop-only" style={{ marginTop: 'auto', paddingTop: '16px' }}>
                            <Button variant="outline" fullWidth className="btn-view-all">전체 보기</Button>
                        </div>
                    </Card>

                    {/* Mobile Action Buttons for Map & Expenses */}
                    <div className="mobile-only">
                        <div className="mobile-action-grid">
                            <Link to={`/groups/${id}/expenses`} className="action-card-btn">
                                <Receipt size={24} className="action-icon" />
                                <span>소비 내역</span>
                            </Link>
                            <button className="action-card-btn">
                                <MapPin size={24} className="action-icon" />
                                <span>지도 보기</span>
                            </button>
                        </div>
                    </div>

                    {/* Map View Widget Placeholder (Desktop) */}
                    <Card className="dashboard-widget map-widget desktop-only" padding="none">
                        <div className="widget-header custom-map-header">
                            <h3>지도 보기</h3>
                        </div>
                        {/* 카카오맵이 마운트될 컨테이너 */}
                        <div style={{ position: 'relative', width: '100%', height: '180px', backgroundColor: 'var(--color-background)' }}>
                            <div id="map" ref={mapRef} style={{ width: '100%', height: '100%' }}></div>
                        </div>
                    </Card>

                    {/* Expenses List Widget (Desktop) */}
                    <Card className="dashboard-widget expense-widget desktop-only">
                        <div className="widget-header">
                            <h3>소비 내역</h3>
                            <Link to={`/groups/${id}/expenses`} className="text-btn">
                                더 보기 <ArrowRight size={16} />
                            </Link>
                        </div>
                        <div className="expense-list">
                            <div className="expense-item" onClick={() => navigate(`/groups/${id}/expenses`)}>
                                <div className="expense-icon coffee">☕</div>
                                <div className="expense-details">
                                    <div className="expense-name">카페 버블</div>
                                    <div className="expense-date">4/20</div>
                                </div>
                                <div className="expense-cost">₩ 24,500</div>
                            </div>
                            <div className="expense-item" onClick={() => navigate(`/groups/${id}/expenses`)}>
                                <div className="expense-icon food">🍜</div>
                                <div className="expense-details">
                                    <div className="expense-name">면의열</div>
                                    <div className="expense-date">4/19</div>
                                </div>
                                <div className="expense-cost">₩ 18,200</div>
                            </div>
                        </div>
                        <Button variant="outline" fullWidth size="sm" className="mt-md">
                            <Plus size={16} /> 지출 추가
                        </Button>
                    </Card>

                    {/* Timeline Widget */}
                    <Card className="dashboard-widget timeline-widget">
                        <div className="widget-header">
                            <h3>타임라인</h3>
                            <button className="text-btn" onClick={() => navigate('/timeline')}>더 보기 <ArrowRight size={16} /></button>
                        </div>
                        <div className="timeline-horizontal-scroll">
                            <div className="timeline-card">
                                <img src={landscape5} alt="timeline" className="timeline-card-img" />
                                <div className="timeline-card-content">
                                    <div className="timeline-date">4/19</div>
                                    <div className="timeline-title">송정 디저트바</div>
                                </div>
                            </div>
                            <div className="timeline-card">
                                <img src={landscape2} alt="timeline" className="timeline-card-img" />
                                <div className="timeline-card-content">
                                    <div className="timeline-date">4/18</div>
                                    <div className="timeline-title">청사포 정류장 <MapPin size={14} className="pin-icon" /></div>
                                </div>
                            </div>
                        </div>
                    </Card>

                    {/* Split Action Widget */}
                    <div className="split-action-widget" onClick={() => navigate(`/groups/${id}/split`)} style={{ cursor: 'pointer' }}>
                        <div className="split-text">
                            <h3>N빵하기</h3>
                            <p>반달빵 & N명 구제</p>
                        </div>
                        <div className="split-image-righted">
                            <img src={characterSitting} alt="N빵 캐릭터" />
                        </div>
                        <button className="split-btn">
                            시작하기 <ArrowRight size={20} />
                        </button>
                    </div>
                </div>
            </div>
        </div >
    );
};

export default GroupDetailPage;
