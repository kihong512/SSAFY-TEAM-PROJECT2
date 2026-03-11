import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Bell, Search, Menu, ChevronDown, ChevronUp } from 'lucide-react';
import Card from '../components/ui/Card';
import Avatar, { AvatarGroup } from '../components/ui/Avatar';
import './MainPage.css';

const MainPage = () => {
    const navigate = useNavigate();

    // Mock Data
    const mockGroups = [
        {
            id: 1,
            name: '한강 나들이 모임',
            balance: 1240500,
            totalMembers: 10,
            members: [
                { id: 1, name: '김하은', avatar: '' },
                { id: 2, name: '박준서', avatar: '' },
                { id: 3, name: '이서연', avatar: '' },
                { id: 4, name: '최민호', avatar: '' },
                { id: 5, name: '정다연', avatar: '' },
            ],
            themeColor: 'var(--color-primary)'
        },
        {
            id: 2,
            name: '회사 동기들 방배동',
            balance: 450000,
            totalMembers: 6,
            members: [
                { id: 1, name: '지훈', avatar: '' },
                { id: 2, name: '민지', avatar: '' },
                { id: 3, name: '태영', avatar: '' },
            ],
            themeColor: '#5D5FEF'
        },
        {
            id: 3,
            name: '주말 풋살 모임',
            balance: 85000,
            totalMembers: 12,
            members: [
                { id: 1, name: '영수', avatar: '' },
                { id: 2, name: '철민', avatar: '' },
            ],
            themeColor: 'var(--color-secondary)'
        },
        {
            id: 4,
            name: '동창회 모임',
            balance: 2100000,
            totalMembers: 15,
            members: [
                { id: 1, name: '성민', avatar: '' },
                { id: 2, name: '유진', avatar: '' },
            ],
            themeColor: '#FF6B6B'
        },
        {
            id: 5,
            name: '디자인 스터디',
            balance: 120000,
            totalMembers: 4,
            members: [
                { id: 1, name: '하은', avatar: '' },
                { id: 2, name: '소윤', avatar: '' },
            ],
            themeColor: '#4ECDC4'
        },
        {
            id: 6,
            name: '가족 여행 적금',
            balance: 5600000,
            totalMembers: 4,
            members: [
                { id: 1, name: '아빠', avatar: '' },
                { id: 2, name: '엄마', avatar: '' },
            ],
            themeColor: '#FFA502'
        }
    ];

    const [isExpanded, setIsExpanded] = useState(false);
    const displayedGroups = isExpanded ? mockGroups : mockGroups.slice(0, 3);

    return (
        <div className="main-page-container">
            {/* Desktop Header */}
            <header className="detail-header desktop-only-flex">
                <div style={{ flex: 1 }}></div>
                <div className="header-actions">
                    <button className="icon-btn-sm"><Search size={20} /></button>
                    <button className="icon-btn-sm"><Bell size={20} /></button>
                    <button className="icon-btn-sm"><Menu size={20} /></button>
                </div>
            </header>

            {/* Mobile Sticky Header */}
            <div className="main-sticky-header mobile-only-flex">
                <div className="header-title" style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#111827' }}>
                    홈
                </div>
                <div className="header-actions">
                    <button className="icon-btn-sm"><Search size={20} /></button>
                    <button className="icon-btn-sm"><Bell size={20} /></button>
                    <button className="icon-btn-sm"><Menu size={20} /></button>
                </div>
            </div>

            <div className="main-content-layout">
                <div className="greeting-section">
                    <h1 className="greeting">안녕하세요, 김하은님 👋</h1>
                    <p className="greeting-sub">어떤 모임을 관리해볼까요?</p>
                </div>

                <section className="group-list-section">
                    <div className="section-header">
                        <h2>내 모임 <span className="count">{mockGroups.length}</span></h2>
                        <button className="add-group-btn" onClick={() => navigate('/create')}>
                            <Plus size={18} /> 새 모임
                        </button>
                    </div>

                    <div className="group-grid">
                        {displayedGroups.map(group => (
                            <Card
                                key={group.id}
                                className="group-card"
                                onClick={() => navigate(`/groups/${group.id}`)}
                            >
                                <div className="group-card-header">
                                    <h3 className="group-name">{group.name}</h3>
                                    <div className="group-menu">•••</div>
                                </div>

                                <div className="group-balance">
                                    <span className="currency">₩</span>
                                    <span className="amount">{group.balance.toLocaleString()}</span>
                                </div>

                                <div className="group-footer">
                                    <AvatarGroup max={4} totalCount={group.totalMembers}>
                                        {group.members.map(member => (
                                            <Avatar
                                                key={member.id}
                                                name={member.name}
                                                size="sm"
                                                stacked
                                            />
                                        ))}
                                    </AvatarGroup>
                                    <div className="group-status">
                                        <span className="status-dot" style={{ backgroundColor: group.themeColor }}></span> 활성
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </div>

                    {mockGroups.length > 3 && (
                        <div className="show-more-container">
                            <button className="show-more-btn" onClick={() => setIsExpanded(!isExpanded)}>
                                {isExpanded ? (
                                    <>접기 <ChevronUp className="toggle-icon is-up" size={18} /></>
                                ) : (
                                    <>더보기 <ChevronDown className="toggle-icon is-down" size={18} /></>
                                )}
                            </button>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
};

export default MainPage;
