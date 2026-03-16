import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Search, CheckCircle2, ChevronDown, Wallet } from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import './TransferPage.css';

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

const TransferPage = () => {
    const navigate = useNavigate();
    const [selectedBank, setSelectedBank] = useState(null);
    const [accountNumber, setAccountNumber] = useState('');
    const [amount, setAmount] = useState('');
    const [recipientName, setRecipientName] = useState('');
    const [showBankList, setShowBankList] = useState(false);

    const myBalance = 1284500;

    useEffect(() => {
        if (accountNumber.length >= 10) setRecipientName('김송아');
        else setRecipientName('');
    }, [accountNumber]);

    const handleAmountChange = (e) => setAmount(e.target.value.replace(/[^0-9]/g, ''));
    const addAmount = (val) => setAmount((parseInt(amount || '0') + val).toString());

    const remainingBalance = myBalance - (parseInt(amount || '0'));
    const isBalanceNegative = remainingBalance < 0;

    const handleTransfer = () => {
        if (!selectedBank || !accountNumber || !amount || isBalanceNegative) return;
        alert(`${recipientName}님께 ${parseInt(amount).toLocaleString()}원 송금을 완료했습니다.`);
        navigate('/profile/history');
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
                <h2 className="content-title">이체하기</h2>
                <div className="transfer-form-layout">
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
                            <input type="text" className="styled-input" placeholder="계좌번호를 입력해주세요" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value.replace(/[^0-9]/g, ''))} />
                            <Search size={18} className="input-deco-icon" />
                        </div>
                        {recipientName && (
                            <div className="recipient-preview animate-fade-in">
                                <CheckCircle2 size={14} className="text-primary" />
                                <span>예금주: <strong>{recipientName}</strong></span>
                            </div>
                        )}
                    </section>

                    <section className="form-section">
                        <label className="section-label">보낼 금액</label>
                        <div className="amount-input-wrapper">
                            <input type="text" className="amount-input" placeholder="0" value={amount ? parseInt(amount).toLocaleString() : ''} onChange={handleAmountChange} />
                            <span className="currency-unit">원</span>
                        </div>
                        <div className="quick-amount-btns">
                            <button onClick={() => addAmount(10000)}>+1만</button>
                            <button onClick={() => addAmount(50000)}>+5만</button>
                            <button onClick={() => addAmount(100000)}>+10만</button>
                            <button onClick={() => setAmount(myBalance.toString())}>전액</button>
                        </div>
                        {amount && (
                            <div className={`balance-prediction ${isBalanceNegative ? 'negative' : ''}`}>
                                <Wallet size={14} />
                                <span>이체 후 잔액: <strong>{remainingBalance.toLocaleString()} 원</strong></span>
                                {isBalanceNegative && <span className="balance-error">잔액이 부족합니다</span>}
                            </div>
                        )}
                    </section>
                </div>
                <div className="transfer-footer">
                    <button className="main-transfer-btn" disabled={!selectedBank || !accountNumber || !amount || isBalanceNegative} onClick={handleTransfer}>
                        {parseInt(amount || '0').toLocaleString()} 원 이체하기
                    </button>
                </div>
            </div>
        </div>
    );
};

export default TransferPage;
