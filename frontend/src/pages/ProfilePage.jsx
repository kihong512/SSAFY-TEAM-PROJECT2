import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, CreditCard, RefreshCw, List, Bell, Shield, LogOut, ChevronRight } from 'lucide-react';
import Avatar from '../components/ui/Avatar';
import Card from '../components/ui/Card';
import './ProfilePage.css';

const ProfilePage = () => {
    const navigate = useNavigate();
    const [pushEnabled, setPushEnabled] = useState(true);

    return (
        <div className="profile-page">
            <header className="page-header">
                <h1 className="page-title">내 정보</h1>
            </header>

            {/* User Profile Summary */}
            <section className="profile-summary">
                <div className="profile-info-row">
                    <Avatar size="lg" />
                    <div className="profile-text">
                        <h2>김하은</h2>
                        <p>haene@example.com</p>
                    </div>
                    <button className="edit-btn">수정</button>
                </div>
            </section>

            {/* Main Settings Sections */}
            <div className="settings-list">

                <Card className="settings-card" noShadow padding="none">
                    <div className="settings-group-title">금융 및 계좌</div>

                    <div className="settings-item" onClick={() => navigate('/profile/accounts')}>
                        <div className="item-icon-wrapper"><CreditCard size={20} /></div>
                        <div className="item-content">
                            <h4>내 계좌 관리</h4>
                            <p>연결된 계좌: 신한은행 110-***</p>
                        </div>
                        <ChevronRight className="item-arrow" size={20} />
                    </div>

                    <div className="settings-item" onClick={() => navigate('/profile/auto-transfer')}>
                        <div className="item-icon-wrapper"><RefreshCw size={20} /></div>
                        <div className="item-content">
                            <h4>자동이체 설정</h4>
                            <p>2개 모임에 회비 자동 납부 중</p>
                        </div>
                        <ChevronRight className="item-arrow" size={20} />
                    </div>

                    <div className="settings-item border-none" onClick={() => navigate('/profile/history')}>
                        <div className="item-icon-wrapper"><List size={20} /></div>
                        <div className="item-content">
                            <h4>이체 내역 조회</h4>
                        </div>
                        <ChevronRight className="item-arrow" size={20} />
                    </div>
                </Card>

                <Card className="settings-card" noShadow padding="none">
                    <div className="settings-group-title">앱 설정</div>

                    <div className="settings-item">
                        <div className="item-icon-wrapper"><Bell size={20} /></div>
                        <div className="item-content">
                            <h4>푸시 알림</h4>
                            <p>모임 공지 및 N빵 알림 수신</p>
                        </div>
                        {/* Toggle Switch */}
                        <label className="toggle-switch">
                            <input type="checkbox" checked={pushEnabled} onChange={() => setPushEnabled(!pushEnabled)} />
                            <span className="slider round"></span>
                        </label>
                    </div>

                    <div className="settings-item border-none" onClick={() => navigate('/profile/security')}>
                        <div className="item-icon-wrapper"><Shield size={20} /></div>
                        <div className="item-content">
                            <h4>간편 비밀번호 관리</h4>
                            <p>결제 및 주요 설정 수정 시 사용</p>
                        </div>
                        <ChevronRight className="item-arrow" size={20} />
                    </div>
                </Card>

                <Card className="settings-card" noShadow padding="none">
                    <div className="settings-group-title">기타</div>

                    <div className="settings-item">
                        <div className="item-icon-wrapper text-danger"><LogOut size={20} /></div>
                        <div className="item-content text-danger">
                            <h4>로그아웃</h4>
                        </div>
                    </div>
                    <div className="settings-item border-none">
                        <div className="item-content text-muted" style={{ paddingLeft: '48px' }}>
                            <h4>회원 탈퇴</h4>
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    );
};

export default ProfilePage;
