import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, CheckCircle2, ChevronDown, Users } from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import { createAutoTransfer } from '../api/autotransfers';
import { getMeetings } from '../api/meetings';
import { getMyAccounts } from '../api/accounts';
import { BANK_OPTIONS } from '../lib/banks';
import './AutoTransferSetupPage.css';

const AutoTransferSetupPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const accountInputRef = useRef(null);
    const dropdownRef = useRef(null);
    const bankSelectorRef = useRef(null);
    const bankDropdownRef = useRef(null);

    const [accountNumber, setAccountNumber] = useState('');
    const [amount, setAmount] = useState('');
    const [transferDay, setTransferDay] = useState('');
    const [showGroupDropdown, setShowGroupDropdown] = useState(false);
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [showAllGroups, setShowAllGroups] = useState(false);
    const [selectedBank, setSelectedBank] = useState(null);
    const [showBankList, setShowBankList] = useState(false);
    const [meetings, setMeetings] = useState([]);
    const [accounts, setAccounts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const preselectedGroupId = String(location.state?.preselectedGroupId || '');

    useEffect(() => {
        let isMounted = true;

        async function loadSetupData() {
            setIsLoading(true);
            setErrorMessage('');

            try {
                const [meetingsResponse, accountsResponse] = await Promise.all([
                    getMeetings(),
                    getMyAccounts(),
                ]);

                if (!isMounted) {
                    return;
                }

                setMeetings(Array.isArray(meetingsResponse) ? meetingsResponse : []);
                setAccounts(Array.isArray(accountsResponse) ? accountsResponse : []);

                if (preselectedGroupId) {
                    const matchedGroup = (Array.isArray(meetingsResponse) ? meetingsResponse : []).find(
                        (group) => String(group.meetingId || group.id) === preselectedGroupId,
                    );

                    if (matchedGroup) {
                        setSelectedGroup(matchedGroup);
                        setAccountNumber('');
                        setSelectedBank(null);
                    }
                }
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error.message || '자동이체 설정 화면을 준비하지 못했습니다.');
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        loadSetupData();

        return () => {
            isMounted = false;
        };
    }, [preselectedGroupId]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                dropdownRef.current && !dropdownRef.current.contains(event.target) &&
                accountInputRef.current && !accountInputRef.current.contains(event.target)
            ) {
                setShowGroupDropdown(false);
            }

            if (
                bankDropdownRef.current && !bankDropdownRef.current.contains(event.target) &&
                bankSelectorRef.current && !bankSelectorRef.current.contains(event.target)
            ) {
                setShowBankList(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleKeyDown = (event) => {
        if (event.key === 'Enter') {
            setShowGroupDropdown(false);
            event.target.blur();
        }
    };

    const handleSelectGroup = (group) => {
        setSelectedGroup(group);
        setAccountNumber('');
        setSelectedBank(null);
        setShowGroupDropdown(false);
    };

    const handleAccountChange = (event) => {
        const value = event.target.value.replace(/[^0-9-]/g, '');
        setAccountNumber(value);
        setSelectedGroup(null);
    };

    const handleAmountChange = (event) => setAmount(event.target.value.replace(/[^0-9]/g, ''));

    const addAmount = (value) => {
        const current = amount ? Number(amount.replace(/,/g, '')) : 0;
        setAmount(String(current + value));
    };

    const handleDayChange = (event) => {
        const value = event.target.value.replace(/[^0-9]/g, '');
        if (value === '' || (Number(value) >= 1 && Number(value) <= 31)) {
            setTransferDay(value);
        }
    };

    const isFormValid = () => {
        const hasDestination = selectedGroup || (accountNumber.length > 0 && selectedBank);
        const hasAmount = amount && Number(amount.replace(/,/g, '')) > 0;
        const hasDay = transferDay !== '';
        return hasDestination && hasAmount && hasDay;
    };

    const handleSubmit = async () => {
        if (!isFormValid()) {
            return;
        }

        setIsSubmitting(true);
        setErrorMessage('');

        try {
            await createAutoTransfer({
                meetingId: selectedGroup ? Number(selectedGroup.meetingId) : null,
                depositBankCode: selectedGroup ? null : selectedBank.code,
                depositAccountNo: selectedGroup ? null : accountNumber,
                amount: Number(amount.replace(/,/g, '')),
                transferDay: Number(transferDay),
            });
            navigate('/profile/auto-transfer');
        } catch (error) {
            setErrorMessage(error.message || '자동이체를 등록하지 못했습니다.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="auto-setup-container">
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
                {errorMessage && <p className="auto-transfer-setup-error">{errorMessage}</p>}

                <div className="transfer-form-layout">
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
                                    <span>{selectedGroup.title}</span>
                                </div>
                            )}
                        </div>

                        {showGroupDropdown && (
                            <div className="group-dropdown" ref={dropdownRef}>
                                <div className="group-dropdown-title">내 모임 목록</div>
                                {(showAllGroups ? meetings : meetings.slice(0, 3)).map((group) => (
                                    <div
                                        key={group.meetingId}
                                        className={`group-dropdown-item ${selectedGroup?.meetingId === group.meetingId ? 'selected' : ''}`}
                                        onClick={() => handleSelectGroup(group)}
                                    >
                                        <div className="group-dropdown-icon"><Users size={18} /></div>
                                        <div className="group-dropdown-info">
                                            <span className="group-dropdown-name">{group.title}</span>
                                            <span className="group-dropdown-account">모임 계좌로 자동이체</span>
                                        </div>
                                        {selectedGroup?.meetingId === group.meetingId && <CheckCircle2 size={18} className="check-icon" />}
                                    </div>
                                ))}
                                {meetings.length > 3 && (
                                    <button type="button" className="group-dropdown-more-btn" onClick={() => setShowAllGroups((prev) => !prev)}>
                                        {showAllGroups ? '접기' : '더보기'}
                                    </button>
                                )}
                            </div>
                        )}
                    </section>

                    {accountNumber && !selectedGroup && (
                        <section className="form-section animate-fade-in">
                            <label className="section-label">은행 선택</label>
                            <div
                                ref={bankSelectorRef}
                                className={`bank-selector ${selectedBank ? 'has-bank' : ''}`}
                                onClick={() => setShowBankList((prev) => !prev)}
                            >
                                {selectedBank ? (
                                    <div className="selected-bank-info">
                                        <div className="bank-logo-sm" style={{ backgroundColor: selectedBank.color }}>{selectedBank.shortName[0]}</div>
                                        <span className="bank-name-label">{selectedBank.name}</span>
                                    </div>
                                ) : <span className="selector-placeholder">은행을 선택해주세요</span>}
                                <ChevronDown size={20} className={`selector-arrow ${showBankList ? 'open' : ''}`} />
                            </div>
                            {showBankList && (
                                <div className="bank-grid-dropdown" ref={bankDropdownRef}>
                                    {BANK_OPTIONS.map((bank) => (
                                        <div key={bank.code} className="bank-grid-item" onClick={() => { setSelectedBank(bank); setShowBankList(false); }}>
                                            <div className="bank-logo" style={{ backgroundColor: bank.color }}>{bank.shortName[0]}</div>
                                            <span>{bank.shortName}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    )}

                    <section className="form-section">
                        <label className="section-label">이체할 금액</label>
                        <div className="amount-input-wrapper">
                            <input
                                type="text"
                                className="amount-input"
                                placeholder="0"
                                value={amount ? Number(amount).toLocaleString('ko-KR') : ''}
                                onChange={handleAmountChange}
                            />
                            <span className="currency-unit">원</span>
                        </div>
                        <div className="quick-amount-btns">
                            <button type="button" onClick={() => addAmount(10000)}>+1만</button>
                            <button type="button" onClick={() => addAmount(50000)}>+5만</button>
                            <button type="button" onClick={() => addAmount(100000)}>+10만</button>
                            <button type="button" onClick={() => setAmount('')}>초기화</button>
                        </div>
                    </section>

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

                    {accounts.length === 0 && !isLoading && (
                        <section className="form-section">
                            <p className="day-hint">출금 계좌가 없어 자동이체를 등록할 수 없습니다.</p>
                        </section>
                    )}
                </div>

                <div className="transfer-footer">
                    <button
                        className="main-transfer-btn"
                        disabled={!isFormValid() || isLoading || isSubmitting || accounts.length === 0}
                        onClick={handleSubmit}
                    >
                        {isSubmitting ? '자동이체 등록 중...' : '자동이체 설정하기'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AutoTransferSetupPage;
