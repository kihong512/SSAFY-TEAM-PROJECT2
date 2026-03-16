import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Shield, LogOut, RefreshCw, ChevronRight, Menu, Send, UserX } from 'lucide-react';
import Avatar from '../components/ui/Avatar';
import Card from '../components/ui/Card';
import cardImg from '../assets/char-card.png';
import './ProfilePage.css';

const ProfilePage = () => {
    const navigate = useNavigate();
    const [pushEnabled, setPushEnabled] = useState(true);

    const accountInfo = {
        bank: '신한은행',
        number: '110-452-112345',
        balance: '1,284,500',
    };

    return (
        <div className="profile-page">
            {/* Top Header - Sticky */}
            <header className="detail-header">
                <div style={{ flex: 1 }}></div>
                <div className="header-actions">
                    <button className="icon-btn-sm"><Bell size={20} /></button>
                    <button className="icon-btn-sm"><Menu size={20} /></button>
                </div>
            </header>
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
                </div>
            </section>

            {/* Account Card Section - Unified Design */}
            {/* Main Content Sections - Unified in one list */}
            <div className="settings-list">
                <Card className="settings-card" noShadow padding="none">
                    <div className="settings-group-title">금융 및 계좌</div>
                    <div className="account-card-container">
                        <div
                            className="account-card-wrapper"
                            onClick={() => navigate('/profile/history')}
                        >
                            <img src={cardImg} alt="" className="account-card-deco" />
                            <div className="account-card-top-row">
                                <div className="account-card-name-group">
                                    <div className="account-bank-name">{accountInfo.bank}</div>
                                    <div className="account-card-label">내 계좌</div>
                                </div>
                                <div className="account-card-actions">
                                    <button
                                        className="auto-transfer-btn"
                                        onClick={(e) => { e.stopPropagation(); navigate('/profile/auto-transfer'); }}
                                    >
                                        <RefreshCw size={11} />
                                        자동이체 관리
                                    </button>
                                    <button
                                        className="transfer-action-btn"
                                        onClick={(e) => { e.stopPropagation(); navigate('/profile/transfer'); }}
                                    >
                                        <Send size={11} />
                                        이체하기
                                    </button>
                                </div>
                            </div>
                            <div className="account-card-chip">
                                <div className="chip-inner">
                                    <div className="chip-line h" />
                                    <div className="chip-line v" />
                                </div>
                            </div>
                            <div className="account-card-number-row">
                                {accountInfo.number.replace(/-/g, ' ')}
                            </div>
                            <div className="account-card-bottom-row">
                                <div className="account-card-bottom-left">
                                    <div className="account-balance-label">잔액</div>
                                    <div className="account-balance">₩ {accountInfo.balance}</div>
                                </div>
                            </div>
                        </div>
                        <div className="account-card-hint">
                            <ChevronRight size={14} />
                            카드를 누르면 이체 내역을 볼 수 있어요
                        </div>
                    </div>
                </Card>

                <Card className="settings-card" noShadow padding="none">
                    <div className="settings-item" onClick={() => navigate('/profile/push-history')}>
                        <div className="item-icon-wrapper"><Bell size={20} /></div>
                        <div className="item-content">
                            <h4>푸시 알림</h4>
                            <p>모임 공지 및 N빵 알림 수신</p>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <label className="toggle-switch" onClick={(e) => e.stopPropagation()}>
                                <input type="checkbox" checked={pushEnabled} onChange={() => setPushEnabled(!pushEnabled)} />
                                <span className="slider round"></span>
                            </label>
                            <ChevronRight className="item-arrow" size={20} />
                        </div>
                    </div>
                    <div className="settings-item border-none" onClick={() => navigate('/profile/security')}>
                        <div className="item-icon-wrapper"><Shield size={20} /></div>
                        <div className="item-content">
                            <h4>보안 설정</h4>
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
                        <div className="item-icon-wrapper text-danger"><UserX size={20} /></div>
                        <div className="item-content">
                            <h4>회원 탈퇴</h4>
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    );
};

export default ProfilePage;
