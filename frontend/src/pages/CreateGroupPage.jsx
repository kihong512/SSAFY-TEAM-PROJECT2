import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import { getMyAccounts } from '../api/accounts';
import { createMeeting } from '../api/meetings';
import { formatMoney } from '../lib/formatters';
import './CreateGroupPage.css';

const emptyAccounts = [];

const CreateGroupPage = () => {
    const navigate = useNavigate();
    const [accounts, setAccounts] = useState(emptyAccounts);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        duesAmount: '',
        duesDay: '',
        lateInterestRate: '',
        meetingAccountId: '',
    });
    const [isLoadingAccounts, setIsLoadingAccounts] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    useEffect(() => {
        let isMounted = true;

        async function loadAccounts() {
            setIsLoadingAccounts(true);
            setErrorMessage('');

            try {
                const response = await getMyAccounts();
                const nextAccounts = Array.isArray(response) ? response : emptyAccounts;

                if (isMounted) {
                    setAccounts(nextAccounts);
                    setFormData((prev) => ({
                        ...prev,
                        meetingAccountId: prev.meetingAccountId || String(nextAccounts[0]?.accountId ?? ''),
                    }));
                }
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error.message || '계좌 목록을 불러오지 못했습니다.');
                }
            } finally {
                if (isMounted) {
                    setIsLoadingAccounts(false);
                }
            }
        }

        loadAccounts();

        return () => {
            isMounted = false;
        };
    }, []);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setIsSubmitting(true);
        setErrorMessage('');

        try {
            const response = await createMeeting({
                title: formData.title.trim(),
                description: formData.description.trim() || null,
                coverImg: null,
                duesAmount: formData.duesAmount ? Number(formData.duesAmount) : null,
                duesDay: formData.duesDay ? Number(formData.duesDay) : null,
                lateInterestRate: formData.lateInterestRate ? Number(formData.lateInterestRate) : null,
                meetingAccountId: Number(formData.meetingAccountId),
            });

            navigate(`/groups/${response.meetingId}`);
        } catch (error) {
            setErrorMessage(error.message || '모임을 생성하지 못했습니다.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="create-group-container">
            <header className="detail-header desktop-only-flex">
                <div className="tr-header-back" onClick={() => navigate(-1)}>
                    <ChevronLeft size={20} />
                    <span>뒤로</span>
                </div>
                <div className="header-actions">
                    <NotificationDropdown />
                    <GroupContextMenu />
                </div>
            </header>

            <header className="main-sticky-header mobile-only-flex" style={{ padding: '12px 20px' }}>
                <div className="tr-header-back" onClick={() => navigate(-1)}>
                    <ChevronLeft size={20} />
                </div>
                <div className="header-actions">
                    <NotificationDropdown />
                    <GroupContextMenu />
                </div>
            </header>

            <div className="transfer-content">
                <h2 className="content-title">새 모임 만들기</h2>
                {errorMessage && <p className="create-group-error">{errorMessage}</p>}

                <form className="create-group-form" onSubmit={handleSubmit}>
                    <div className="transfer-form-layout">
                        <section className="form-section">
                            <label className="section-label">모임 이름</label>
                            <input
                                className="styled-input w-full"
                                type="text"
                                name="title"
                                placeholder="예: 강남 풋살 모임, 주말 맛집 탐방 등"
                                value={formData.title}
                                onChange={handleChange}
                                required
                            />
                        </section>

                        <section className="form-section">
                            <label className="section-label">모임 설명 (선택)</label>
                            <textarea
                                className="styled-input w-full"
                                name="description"
                                placeholder="어떤 모임인지 간단히 설명해주세요."
                                rows="3"
                                value={formData.description}
                                onChange={handleChange}
                            ></textarea>
                        </section>

                        <section className="form-section">
                            <label className="section-label">공용 계좌</label>
                            <select
                                className="styled-input w-full"
                                name="meetingAccountId"
                                value={formData.meetingAccountId}
                                onChange={handleChange}
                                disabled={isLoadingAccounts || accounts.length === 0}
                                required
                            >
                                <option value="">계좌를 선택해주세요</option>
                                {accounts.map((account) => (
                                    <option key={account.accountId} value={account.accountId}>
                                        {`${account.bankName} ${account.accountNo} · ${formatMoney(account.accountBalance)}`}
                                    </option>
                                ))}
                            </select>
                            <p className="form-feedback">
                                {isLoadingAccounts
                                    ? '계좌 목록을 불러오는 중입니다.'
                                    : '모임 통장으로 사용할 계좌를 선택해주세요.'}
                            </p>
                        </section>

                        <section className="form-section">
                            <label className="section-label">기본 회비 (선택)</label>
                            <div className="amount-input-wrapper w-full">
                                <input
                                    type="number"
                                    className="amount-input w-full"
                                    name="duesAmount"
                                    placeholder="0"
                                    value={formData.duesAmount}
                                    onChange={handleChange}
                                />
                                <span className="currency-unit">원</span>
                            </div>
                            <p className="form-feedback">나중에 변경할 수 있습니다.</p>
                        </section>

                        <section className="form-section">
                            <label className="section-label">회비 납부일 (선택)</label>
                            <input
                                className="styled-input w-full"
                                type="number"
                                min="1"
                                max="31"
                                name="duesDay"
                                placeholder="매월 몇 일인지 입력해주세요"
                                value={formData.duesDay}
                                onChange={handleChange}
                            />
                        </section>

                        <section className="form-section">
                            <label className="section-label">연체 이자율 (선택)</label>
                            <div className="amount-input-wrapper w-full">
                                <input
                                    type="number"
                                    className="amount-input w-full"
                                    name="lateInterestRate"
                                    placeholder="0"
                                    step="0.1"
                                    value={formData.lateInterestRate}
                                    onChange={handleChange}
                                />
                                <span className="currency-unit">%</span>
                            </div>
                        </section>
                    </div>

                    <div className="transfer-footer">
                        <button
                            className="main-transfer-btn"
                            type="submit"
                            disabled={
                                !formData.title.trim()
                                || !formData.meetingAccountId
                                || isSubmitting
                                || isLoadingAccounts
                            }
                        >
                            {isSubmitting ? '모임 생성 중...' : '모임 만들기'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateGroupPage;
