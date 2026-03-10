import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Bell, Menu, Calendar, CreditCard, XCircle, AlertCircle } from 'lucide-react';
import Card from '../components/ui/Card';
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
        }
    ]);

    const handleCancel = (id) => {
        if (window.confirm('정말 자동이체를 취소하시겠습니까?')) {
            setAutoTransfers(prev => prev.filter(item => item.id !== id));
        }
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
                    <button className="icon-btn-sm"><Bell size={20} /></button>
                    <button className="icon-btn-sm"><Menu size={20} /></button>
                </div>
            </header>

            <div className="auto-transfer-content">
                <section className="info-banner">
                    <AlertCircle size={18} className="info-icon" />
                    <p>등록된 자동이체는 지정된 날짜에 주계좌에서 자동으로 출금됩니다.</p>
                </section>

                <div className="transfer-list">
                    {autoTransfers.length > 0 ? (
                        autoTransfers.map((item) => (
                            <Card key={item.id} className="transfer-card">
                                <div className="transfer-card-header">
                                    <h3 className="group-name">{item.groupName}</h3>
                                    <button
                                        className="cancel-btn"
                                        onClick={() => handleCancel(item.id)}
                                    >
                                        <XCircle size={16} />
                                        취소하기
                                    </button>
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
            </div>
        </div>
    );
};

export default AutoTransferPage;
