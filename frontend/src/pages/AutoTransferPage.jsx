import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Calendar, CreditCard, XCircle, AlertCircle, Plus, ChevronRight, ChevronDown, ChevronUp } from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import Card from '../components/ui/Card';
import charTransferImg from '../assets/char-transfer.png';
import './AutoTransferPage.css';

const AutoTransferPage = () => {
    const navigate = useNavigate();

    // Mock data for auto-transfers
    const [autoTransfers, setAutoTransfers] = useState([
        {
            id: 1,
            groupName: '한강 나들이 모임',
            amount: '30,000',
            transferDay: 15,
            status: 'active'
        },
        {
            id: 2,
            groupName: '동창회',
            amount: '50,000',
            transferDay: 1,
            status: 'active'
        },
        {
            id: 3,
            groupName: '우리 가족',
            amount: '100,000',
            transferDay: 25,
            status: 'active'
        },
        {
            id: 4,
            groupName: '러닝 크루',
            amount: '20,000',
            transferDay: 10,
            status: 'active'
        },
        {
            id: 5,
            groupName: '독서 모임',
            amount: '15,000',
            transferDay: 5,
            status: 'active'
        }
    ]);

    const [isListExpanded, setIsListExpanded] = useState(false);
    const displayedTransfers = isListExpanded ? autoTransfers : autoTransfers.slice(0, 3);

    const [showCancelModal, setShowCancelModal] = useState(false);
    const [selectedId, setSelectedId] = useState(null);

    const handleCancelClick = (id) => {
        setSelectedId(id);
        setShowCancelModal(true);
    };

    const confirmCancel = () => {
        setAutoTransfers(prev => prev.filter(item => item.id !== selectedId));
        setShowCancelModal(false);
        setSelectedId(null);
    };

    const closeCancelModal = () => {
        setShowCancelModal(false);
        setSelectedId(null);
    };

    const getNextTransferDate = (day) => {
        const today = new Date();
        let year = today.getFullYear();
        let month = today.getMonth() + 1;

        // If today's day is past the transfer day, next transfer is next month
        if (today.getDate() > day) {
            month += 1;
            if (month > 12) {
                month = 1;
                year += 1;
            }
        }

        return `${year}년 ${month < 10 ? '0' + month : month}월 ${day < 10 ? '0' + day : day}일`;
    };

    return (
        <div className="auto-transfer-container">
            {/* Top Header - Sticky */}
            <header className="detail-header">
                <div className="at-header-back" onClick={() => navigate(-1)}>
                    <ChevronLeft size={20} />
                    <span>뒤로</span>
                </div>
                <div className="header-actions">
                    <NotificationDropdown />
                    <GroupContextMenu />
                </div>
            </header>

            <div className="auto-transfer-content">
                <h2 className="content-title">자동이체 관리</h2>
                <section className="info-banner">
                    <AlertCircle size={18} className="info-icon" />
                    <p>등록된 자동이체는 지정된 날짜에 주계좌에서 자동으로 출금됩니다.</p>
                </section>

                <button className="setup-trigger-card" onClick={() => navigate('/profile/auto-transfer/setup')}>
                    <div className="setup-trigger-info">
                        <span className="setup-trigger-title">자동이체 설정하기</span>
                        <span className="setup-trigger-desc">새로운 자동이체를 등록하고 관리해보세요</span>
                    </div>
                    <img src={charTransferImg} alt="Transfer Character" className="setup-trigger-bg-img" />
                </button>

                <div className="list-section">
                    <h3 className="transfer-section-title">자동이체 모임 목록</h3>
                    <div className="transfer-list">
                        {autoTransfers.length > 0 ? (
                            displayedTransfers.map((item) => (
                                <Card key={item.id} className="transfer-card">
                                    <div className="transfer-card-header">
                                        <h3 className="group-name">{item.groupName}</h3>
                                        <button
                                            className="cancel-btn"
                                            onClick={() => handleCancelClick(item.id)}
                                        >
                                            <XCircle size={16} />
                                            취소하기
                                        </button>
                                    </div>
                                    <div className="next-payment-info">
                                        다음 이체일은 <span>{getNextTransferDate(item.transferDay)}</span>입니다.
                                    </div>
                                    <div className="transfer-details">
                                        <div className="detail-item">
                                            <div className="detail-label">
                                                <CreditCard size={14} />
                                                이체 금액
                                            </div>
                                            <div className="detail-value">₩ {item.amount}</div>
                                        </div>
                                        <div className="detail-item">
                                            <div className="detail-label">
                                                <Calendar size={14} />
                                                이체일
                                            </div>
                                            <div className="detail-value">매월 {item.transferDay}일</div>
                                        </div>
                                    </div>
                                </Card>
                            ))
                        ) : (
                            <div className="empty-state">
                                <p>등록된 자동이체 내역이 없습니다.</p>
                            </div>
                        )}
                    </div>
                    {autoTransfers.length > 3 && (
                        <div className="show-more-container">
                            <button 
                                className="show-more-btn" 
                                onClick={() => setIsListExpanded(!isListExpanded)}
                            >
                                {isListExpanded ? (
                                    <>접기 <ChevronUp size={16} /></>
                                ) : (
                                    <>더보기 <ChevronDown size={16} /></>
                                )}
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Cancel Confirmation Modal */}
            {showCancelModal && (
                <div className="delete-modal-overlay" onClick={closeCancelModal}>
                    <div className="delete-modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="delete-modal-header">
                            <h3 className="delete-modal-title">자동이체 취소</h3>
                        </div>
                        <div className="delete-modal-body">
                            <p className="delete-modal-message">자동이체를 취소하시겠습니까?</p>
                            <p className="delete-modal-sub">다음 이체일부터 자동이체가 중지됩니다.</p>
                        </div>
                        <div className="delete-modal-footer">
                            <button className="delete-action-btn secondary" onClick={closeCancelModal}>닫기</button>
                            <button className="delete-action-btn danger" onClick={confirmCancel}>취소하기</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AutoTransferPage;
