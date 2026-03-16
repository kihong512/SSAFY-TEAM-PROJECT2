import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Search, CheckCircle2, ChevronDown, Users } from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import './AutoTransferSetupPage.css';

const AutoTransferSetupPage = () => {
    const navigate = useNavigate();
    const accountInputRef = useRef(null);
    const dropdownRef = useRef(null);
    const bankSelectorRef = useRef(null);
    const bankDropdownRef = useRef(null);

    // Form States
    const [accountNumber, setAccountNumber] = useState('');
    const [amount, setAmount] = useState('');
    const [transferDay, setTransferDay] = useState('');
    const [showGroupDropdown, setShowGroupDropdown] = useState(false);
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [showAllGroups, setShowAllGroups] = useState(false);
    const [selectedBank, setSelectedBank] = useState(null);
    const [showBankList, setShowBankList] = useState(false);

    const BANKS = [
        { id: 'shinhan', name: '신한', color: '#0046FF' },
        { id: 'kookmin', name: '국민', color: '#FFBC00' },
        { id: 'kakao', name: '카카오', color: '#FEE500' },
        { id: 'toss', name: '토스', color: '#2C2C2C' },
        { id: 'woori', name: '우리', color: '#2D79CA' },
        { id: 'hana', name: '하나', color: '#009490' },
        { id: 'nonghyup', name: '농협', color: '#009F40' },
        { id: 'ibk', name: '기업', color: '#00539C' },
    ];

    // Mock groups with account numbers
    const availableGroups = [
        { id: 1, name: '강남 맛집 탐방', account: '110-432-998712' },
        { id: 2, name: '러닝 크루 2기', account: '110-455-337821' },
        { id: 3, name: '대학 동기 모임', account: '110-478-112039' },
        { id: 4, name: '가족 여행 계모임', account: '110-490-558743' },
        { id: 5, name: '독서 클럽', account: '110-501-223891' },
    ];

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            // Group dropdown
            if (
                dropdownRef.current && !dropdownRef.current.contains(e.target) &&
                accountInputRef.current && !accountInputRef.current.contains(e.target)
            ) {
                setShowGroupDropdown(false);
            }
            
            // Bank dropdown
            if (
                bankDropdownRef.current && !bankDropdownRef.current.contains(e.target) &&
                bankSelectorRef.current && !bankSelectorRef.current.contains(e.target)
            ) {
                setShowBankList(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            setShowGroupDropdown(false);
            e.target.blur();
        }
    };

    const handleSelectGroup = (group) => {
        setSelectedGroup(group);
        setAccountNumber(group.account);
        setShowGroupDropdown(false);
    };

    const handleAccountChange = (e) => {
        const val = e.target.value.replace(/[^0-9-]/g, '');
        setAccountNumber(val);
        setSelectedGroup(null);
        setSelectedBank(null);
    };

    const handleAmountChange = (e) => setAmount(e.target.value.replace(/[^0-9]/g, ''));
    const addAmount = (val) => {
        const current = amount ? parseInt(amount.replace(/,/g, '')) : 0;
        setAmount((current + val).toString());
    };

    const handleDayChange = (e) => {
        const val = e.target.value.replace(/[^0-9]/g, '');
        if (val === '' || (parseInt(val) >= 1 && parseInt(val) <= 31)) {
            setTransferDay(val);
        }
    };

    const isFormValid = () => {
        const hasAccount = accountNumber.length > 0;
        const hasAmount = amount && parseInt(amount.replace(/,/g, '')) > 0;
        const hasDay = transferDay !== '';
        return hasAccount && hasAmount && hasDay;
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

                <div className="transfer-form-layout">
                    {/* Account Number Input with Group Dropdown */}
                    <section className="form-section">
                        <label className="section-label">받는 계좌번호</label>
                        <div className="account-input-area">
                            <input
                                ref={accountInputRef}
                                type="text"
                                className="styled-input account-field"
                                placeholder="계좌번호를 입력하거나 모임을 선택하세요"
                                value={accountNumber}
                                onChange={handleAccountChange}
                                onFocus={() => setShowGroupDropdown(true)}
                                onKeyDown={handleKeyDown}
                            />
                            {selectedGroup && (
                                <div className="selected-group-badge animate-fade-in">
                                    <Users size={14} />
                                    <span>{selectedGroup.name}</span>
                                </div>
                            )}
                        </div>

                        {showGroupDropdown && (
                            <div className="group-dropdown" ref={dropdownRef}>
                                <div className="group-dropdown-title">내 모임 목록</div>
                                {(showAllGroups ? availableGroups : availableGroups.slice(0, 3)).map(group => (
                                    <div
                                        key={group.id}
                                        className={`group-dropdown-item ${selectedGroup?.id === group.id ? 'selected' : ''}`}
                                        onClick={() => handleSelectGroup(group)}
                                    >
                                        <div className="group-dropdown-icon"><Users size={18} /></div>
                                        <div className="group-dropdown-info">
                                            <span className="group-dropdown-name">{group.name}</span>
                                            <span className="group-dropdown-account">{group.account}</span>
                                        </div>
                                        {selectedGroup?.id === group.id && <CheckCircle2 size={18} className="check-icon" />}
                                    </div>
                                ))}
                                {availableGroups.length > 3 && (
                                    <button
                                        className="group-dropdown-more-btn"
                                        onClick={() => setShowAllGroups(!showAllGroups)}
                                    >
                                        {showAllGroups ? '접기' : '더보기'}
                                    </button>
                                )}
                            </div>
                        )}
                    </section>

                    {/* Bank Selector - only when manually entering account */}
                    {accountNumber && !selectedGroup && (
                        <section className="form-section animate-fade-in">
                            <label className="section-label">은행 선택</label>
                            <div 
                                ref={bankSelectorRef}
                                className={`bank-selector ${selectedBank ? 'has-bank' : ''}`} 
                                onClick={() => setShowBankList(!showBankList)}
                            >
                                {selectedBank ? (
                                    <div className="selected-bank-info">
                                        <div className="bank-logo-sm" style={{ backgroundColor: selectedBank.color }}>{selectedBank.name[0]}</div>
                                        <span className="bank-name-label">{selectedBank.name}은행</span>
                                    </div>
                                ) : <span className="selector-placeholder">은행을 선택해주세요</span>}
                                <ChevronDown size={20} className={`selector-arrow ${showBankList ? 'open' : ''}`} />
                            </div>
                            {showBankList && (
                                <div className="bank-grid-dropdown" ref={bankDropdownRef}>
                                    {BANKS.map(bank => (
                                        <div key={bank.id} className="bank-grid-item" onClick={() => { setSelectedBank(bank); setShowBankList(false); }}>
                                            <div className="bank-logo" style={{ backgroundColor: bank.color }}>{bank.name[0]}</div>
                                            <span>{bank.name}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    )}

                    {/* Transfer Amount */}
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

                    {/* Transfer Day - Direct Input Only */}
                    <section className="form-section">
                        <label className="section-label">이체 날짜 (매월)</label>
                        <div className="day-direct-input-wrapper">
                            <span className="day-prefix">매월</span>
                            <input
                                type="text"
                                className="day-direct-input"
                                placeholder="1"
                                value={transferDay}
                                onChange={handleDayChange}
                                maxLength={2}
                            />
                            <span className="day-suffix">일</span>
                        </div>
                        <p className="day-hint">1일 ~ 31일 사이의 날짜를 입력해주세요</p>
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
