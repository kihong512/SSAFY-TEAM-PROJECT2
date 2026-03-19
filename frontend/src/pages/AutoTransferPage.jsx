import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Calendar, CreditCard, XCircle, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import Card from '../components/ui/Card';
import { cancelAutoTransfer, getAutoTransfers } from '../api/autotransfers';
import { formatMoney } from '../lib/formatters';
import charTransferImg from '../assets/char-transfer.png';
import './AutoTransferPage.css';

function formatNextTransferDate(item) {
    if (item.nextTransferDate) {
        const date = new Date(item.nextTransferDate);
        if (!Number.isNaN(date.getTime())) {
            return `${date.getFullYear()}년 ${String(date.getMonth() + 1).padStart(2, '0')}월 ${String(date.getDate()).padStart(2, '0')}일`;
        }
    }

    const today = new Date();
    let year = today.getFullYear();
    let month = today.getMonth() + 1;

    if (today.getDate() > item.transferDay) {
        month += 1;
        if (month > 12) {
            month = 1;
            year += 1;
        }
    }

    return `${year}년 ${String(month).padStart(2, '0')}월 ${String(item.transferDay).padStart(2, '0')}일`;
}

const AutoTransferPage = () => {
    const navigate = useNavigate();
    const [autoTransfers, setAutoTransfers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const [isListExpanded, setIsListExpanded] = useState(false);
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [isCancelling, setIsCancelling] = useState(false);

    useEffect(() => {
        let isMounted = true;

        async function loadAutoTransfers() {
            setIsLoading(true);
            setErrorMessage('');

            try {
                const response = await getAutoTransfers();
                if (isMounted) {
                    setAutoTransfers(Array.isArray(response) ? response : []);
                }
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error.message || '자동이체 목록을 불러오지 못했습니다.');
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        loadAutoTransfers();

        return () => {
            isMounted = false;
        };
    }, []);

    const displayedTransfers = useMemo(
        () => (isListExpanded ? autoTransfers : autoTransfers.slice(0, 3)),
        [autoTransfers, isListExpanded],
    );

    const handleCancelClick = (item) => {
        setSelectedItem(item);
        setShowCancelModal(true);
    };

    const closeCancelModal = () => {
        setShowCancelModal(false);
        setSelectedItem(null);
    };

    const confirmCancel = async () => {
        if (!selectedItem) {
            return;
        }

        setIsCancelling(true);
        setErrorMessage('');

        try {
            await cancelAutoTransfer(selectedItem.autoTransferId);
            setAutoTransfers((prev) =>
                prev.filter((item) => item.autoTransferId !== selectedItem.autoTransferId),
            );
            closeCancelModal();
        } catch (error) {
            setErrorMessage(error.message || '자동이체를 취소하지 못했습니다.');
        } finally {
            setIsCancelling(false);
        }
    };

    return (
        <div className="auto-transfer-container">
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
                {errorMessage && <p className="auto-transfer-error">{errorMessage}</p>}

                <section className="info-banner">
                    <AlertCircle size={18} className="info-icon" />
                    <p>등록된 자동이체는 지정된 날짜에 주계좌에서 자동으로 출금됩니다.</p>
                </section>

                <button className="setup-trigger-card" type="button" onClick={() => navigate('/profile/auto-transfer/setup')}>
                    <div className="setup-trigger-info">
                        <span className="setup-trigger-title">자동이체 설정하기</span>
                        <span className="setup-trigger-desc">새로운 자동이체를 등록하고 관리해보세요</span>
                    </div>
                    <img src={charTransferImg} alt="Transfer Character" className="setup-trigger-bg-img" />
                </button>

                <div className="list-section">
                    <h3 className="transfer-section-title">자동이체 모임 목록</h3>
                    <div className="transfer-list">
                        {isLoading && (
                            <div className="empty-state">
                                <p>자동이체 목록을 불러오는 중입니다.</p>
                            </div>
                        )}

                        {!isLoading && autoTransfers.length === 0 && (
                            <div className="empty-state">
                                <p>등록된 자동이체 내역이 없습니다.</p>
                            </div>
                        )}

                        {!isLoading && displayedTransfers.map((item) => (
                            <Card key={item.autoTransferId} className="transfer-card">
                                <div className="transfer-card-header">
                                    <h3 className="group-name">{item.meetingName || '직접 입력 이체'}</h3>
                                    <button
                                        className="cancel-btn"
                                        type="button"
                                        onClick={() => handleCancelClick(item)}
                                    >
                                        <XCircle size={16} />
                                        취소하기
                                    </button>
                                </div>
                                <div className="next-payment-info">
                                    다음 이체일은 <span>{formatNextTransferDate(item)}</span>입니다.
                                </div>
                                <div className="transfer-details">
                                    <div className="detail-item">
                                        <div className="detail-label">
                                            <CreditCard size={14} />
                                            이체 금액
                                        </div>
                                        <div className="detail-value">{formatMoney(item.amount)}</div>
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
                        ))}
                    </div>

                    {!isLoading && autoTransfers.length > 3 && (
                        <div className="show-more-container">
                            <button className="show-more-btn" type="button" onClick={() => setIsListExpanded((prev) => !prev)}>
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

            {showCancelModal && (
                <div className="delete-modal-overlay" onClick={closeCancelModal}>
                    <div className="delete-modal-content" onClick={(event) => event.stopPropagation()}>
                        <div className="delete-modal-header">
                            <h3 className="delete-modal-title">자동이체 취소</h3>
                        </div>
                        <div className="delete-modal-body">
                            <p className="delete-modal-message">자동이체를 취소하시겠습니까?</p>
                            <p className="delete-modal-sub">다음 이체일부터 자동이체가 중지됩니다.</p>
                        </div>
                        <div className="delete-modal-footer">
                            <button className="delete-action-btn secondary" type="button" onClick={closeCancelModal}>닫기</button>
                            <button className="delete-action-btn danger" type="button" onClick={confirmCancel} disabled={isCancelling}>
                                {isCancelling ? '취소 중...' : '취소하기'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AutoTransferPage;
