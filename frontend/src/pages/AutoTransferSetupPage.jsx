import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Search, CheckCircle2, ChevronDown, Users } from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import './AutoTransferSetupPage.css';

const BANNER_BANKS = [
    { id: 'shinhan', name: '신한', color: '#0046FF' },
    { id: 'kookmin', name: '국민', color: '#FFBC00' },
    { id: 'kakao', name: '카카오', color: '#FEE500' },
    { id: 'toss', name: '토스', color: '#2C2C2C' },
    { id: 'woori', name: '우리', color: '#2D79CA' },
    { id: 'hana', name: '하나', color: '#009490' },
    { id: 'nonghyup', name: '농협', color: '#009F40' },
    { id: 'is', name: '기업', color: '#00539C' },
];

const AutoTransferSetupPage = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('group'); // 'group' or 'manual'

    // Form States
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [selectedBank, setSelectedBank] = useState(null);
    const [accountNumber, setAccountNumber] = useState('');
    const [recipientName, setRecipientName] = useState('');
    const [amount, setAmount] = useState('');
    const [transferDay, setTransferDay] = useState('');
    const [customDay, setCustomDay] = useState('');
    const [showBankList, setShowBankList] = useState(false);

    const [showAllGroups, setShowAllGroups] = useState(false);

    // Mock groups that don't have auto-transfer set up
    const availableGroups = [
        { id: 1, name: '강남 맛집 탐방' },
        { id: 2, name: '러닝 크루 2기' },
        { id: 3, name: '대학 동기 모임' },
        { id: 4, name: '가족 여행 계모임' },
        { id: 5, name: '독서 클럽' },
    ];

    useEffect(() => {
        if (activeTab === 'manual' && accountNumber.length >= 10) setRecipientName('김송아');
        else if (activeTab === 'manual') setRecipientName('');
    }, [accountNumber, activeTab]);

    const handleAmountChange = (e) => setAmount(e.target.value.replace(/[^0-9]/g, ''));
    const addAmount = (val) => {
        const current = amount ? parseInt(amount.replace(/,/g, '')) : 0;
        setAmount((current + val).toString());
    };

    const handleDayChange = (val) => {
        setTransferDay(val);
        setCustomDay('');
    };

    const handleCustomDayChange = (e) => {
        const val = e.target.value.replace(/[^0-9]/g, '');
        if (val === '' || (parseInt(val) >= 1 && parseInt(val) <= 31)) {
            setCustomDay(val);
            setTransferDay('custom');
        }
    };

    const isFormValid = () => {
        const hasAmount = amount && parseInt(amount.replace(/,/g, '')) > 0;
        const hasDay = transferDay === 'custom' ? (customDay !== '') : (transferDay !== '');

        if (activeTab === 'group') {
            return selectedGroup && hasAmount && hasDay;
        } else {
            return selectedBank && accountNumber && recipientName && hasAmount && hasDay;
        }
    };

    const handleSubmit = () => {
        if (!isFormValid()) return;
        alert('자동이체 설정이 완료되었습니다.');
        navigate('/profile/auto-transfer');
    };

    return (
        <div className="transfer-page-container">
            <header className="detail-header">
                <div className="tr-header-back" onClick={() => navigate(-1)}>
                    <ChevronLeft size={20} />
                    <span>뒤로</span>
                </div>
                <div className="header-actions">
                    <NotificationDropdown />
                    <GroupContextMenu />
                </div>
            </header>

            <div className="transfer-content">
                <h2 className="content-title">자동이체 설정하기</h2>

                <div className="tab-container">
                    <button
                        className={`tab-btn ${activeTab === 'group' ? 'active' : ''}`}
                        onClick={() => setActiveTab('group')}
                    >
                        내 모임 선택
                    </button>
                    <button
                        className={`tab-btn ${activeTab === 'manual' ? 'active' : ''}`}
                        onClick={() => setActiveTab('manual')}
                    >
                        직접 입력
                    </button>
                </div>

                <div className="transfer-form-layout">
                    {activeTab === 'group' ? (
                        <section className="form-section">
                            <label className="section-label">내 모임 목록</label>
                            <div className="group-grid">
                                {(showAllGroups ? availableGroups : availableGroups.slice(0, 2)).map(group => (
                                    <div
                                        key={group.id}
                                        className={`group-item ${selectedGroup?.id === group.id ? 'selected' : ''}`}
                                        onClick={() => setSelectedGroup(group)}
                                    >
                                        <div className="group-icon"><Users size={20} /></div>
                                        <span className="group-name-text">{group.name}</span>
                                        {selectedGroup?.id === group.id && <CheckCircle2 size={16} className="check-icon" />}
                                    </div>
                                ))}
                            </div>
                            {availableGroups.length > 2 && (
                                <button
                                    className="show-more-groups-btn"
                                    onClick={() => setShowAllGroups(!showAllGroups)}
                                >
                                    <span>{showAllGroups ? '접기' : '더보기'}</span>
                                    <ChevronDown size={16} className={`show-more-icon ${showAllGroups ? 'open' : ''}`} />
                                </button>
                            )}
                        </section>
                    ) : (
                        <>
                            <section className="form-section">
                                <label className="section-label">은행 선택</label>
                                <div className={`bank-selector ${selectedBank ? 'selected' : ''}`} onClick={() => setShowBankList(!showBankList)}>
                                    {selectedBank ? (
                                        <div className="selected-bank-info">
                                            <div className="bank-logo-sm" style={{ backgroundColor: selectedBank.color }} />
                                            <span className="bank-name">{selectedBank.name}은행</span>
                                        </div>
                                    ) : <span className="selector-placeholder">은행을 선택해주세요</span>}
                                    <ChevronDown size={20} className={`selector-arrow ${showBankList ? 'open' : ''}`} />
                                </div>
                                {showBankList && (
                                    <div className="bank-grid-dropdown">
                                        {BANNER_BANKS.map(bank => (
                                            <div key={bank.id} className="bank-grid-item" onClick={() => { setSelectedBank(bank); setShowBankList(false); }}>
                                                <div className="bank-logo" style={{ backgroundColor: bank.color }}>{bank.name[0]}</div>
                                                <span>{bank.name}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>

                            <section className="form-section">
                                <label className="section-label">계좌번호</label>
                                <div className="input-with-icon">
                                    <input
                                        type="text"
                                        className="styled-input"
                                        placeholder="계좌번호를 입력해주세요"
                                        value={accountNumber}
                                        onChange={(e) => setAccountNumber(e.target.value.replace(/[^0-9]/g, ''))}
                                    />
                                    <Search size={18} className="input-deco-icon" />
                                </div>
                                {recipientName && (
                                    <div className="recipient-preview animate-fade-in">
                                        <CheckCircle2 size={14} className="text-primary" />
                                        <span>예금주: <strong>{recipientName}</strong></span>
                                    </div>
                                )}
                            </section>
                        </>
                    )}

                    <section className="form-section">
                        <label className="section-label">이체할 금액</label>
                        <div className="amount-input-wrapper">
                            <input
                                type="text"
                                className="amount-input"
                                placeholder="0"
                                value={amount ? parseInt(amount).toLocaleString() : ''}
                                onChange={handleAmountChange}
                            />
                            <span className="currency-unit">원</span>
                        </div>
                        <div className="quick-amount-btns">
                            <button onClick={() => addAmount(10000)}>+1만</button>
                            <button onClick={() => addAmount(50000)}>+5만</button>
                            <button onClick={() => addAmount(100000)}>+10만</button>
                            <button onClick={() => setAmount('')}>초기화</button>
                        </div>
                    </section>

                    <section className="form-section">
                        <label className="section-label">이체 날짜 (매월)</label>
                        <div className="day-grid">
                            {[1, 5, 10, 15, 25].map(day => (
                                <button
                                    key={day}
                                    className={`day-btn ${transferDay === day.toString() ? 'selected' : ''}`}
                                    onClick={() => handleDayChange(day.toString())}
                                >
                                    {day}일
                                </button>
                            ))}
                            <div className={`day-custom-wrapper ${transferDay === 'custom' ? 'selected' : ''}`}>
                                <input
                                    type="text"
                                    className="day-custom-input"
                                    placeholder="직접 입력"
                                    value={customDay}
                                    onChange={handleCustomDayChange}
                                />
                                <span className="day-unit">일</span>
                            </div>
                        </div>
                    </section>
                </div>

                <div className="transfer-footer">
                    <button
                        className="main-transfer-btn"
                        disabled={!isFormValid()}
                        onClick={handleSubmit}
                    >
                        자동이체 설정하기
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AutoTransferSetupPage;
