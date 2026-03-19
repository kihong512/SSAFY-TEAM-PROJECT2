import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import PageShell from '../components/layout/PageShell';
import { getMyAccounts } from '../api/accounts';
import { createMeeting } from '../api/meetings';
import { formatMoney } from '../lib/formatters';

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
                        meetingAccountId:
                            prev.meetingAccountId || String(nextAccounts[0]?.accountId ?? ''),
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
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setIsSubmitting(true);
        setErrorMessage('');

        try {
            const payload = {
                title: formData.title.trim(),
                description: formData.description.trim() || null,
                coverImg: null,
                duesAmount: formData.duesAmount ? Number(formData.duesAmount) : null,
                duesDay: formData.duesDay ? Number(formData.duesDay) : null,
                lateInterestRate: formData.lateInterestRate ? Number(formData.lateInterestRate) : null,
                meetingAccountId: Number(formData.meetingAccountId),
            };

            const response = await createMeeting(payload);
            navigate(`/groups/${response.meetingId}`);
        } catch (error) {
            setErrorMessage(error.message || '모임을 생성하지 못했습니다.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const isSubmitDisabled =
        isLoadingAccounts
        || isSubmitting
        || !formData.title.trim()
        || !formData.meetingAccountId;

    return (
        <PageShell title="모임 만들기" backTo="/groups">
            <div className="integration-stack">
                <Card className="integration-card">
                    <div className="integration-card__header">
                        <div>
                            <h2 className="integration-card__title">공용 계좌와 회비 규칙을 한 번에 설정하세요.</h2>
                            <p className="integration-card__description">
                                이번 브랜치에서는 백엔드 스펙에 맞춰 모임 기본 정보와 연결 계좌를 바로 저장합니다.
                            </p>
                        </div>
                    </div>
                </Card>

                {errorMessage && <div className="integration-error">{errorMessage}</div>}

                <Card className="integration-card">
                    <form className="integration-form" onSubmit={handleSubmit}>
                        <div className="integration-field">
                            <label htmlFor="title">모임 이름</label>
                            <input
                                id="title"
                                name="title"
                                placeholder="예: 봄소풍 정산 모임"
                                value={formData.title}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="integration-field">
                            <label htmlFor="description">모임 설명</label>
                            <textarea
                                id="description"
                                name="description"
                                placeholder="모임 소개나 운영 규칙을 적어 주세요."
                                value={formData.description}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="integration-form__row">
                            <div className="integration-field">
                                <label htmlFor="duesAmount">기본 회비</label>
                                <input
                                    id="duesAmount"
                                    name="duesAmount"
                                    type="number"
                                    min="0"
                                    placeholder="예: 30000"
                                    value={formData.duesAmount}
                                    onChange={handleChange}
                                />
                                <span className="integration-field__helper">
                                    비워두면 회비 규칙 없이 모임만 먼저 생성합니다.
                                </span>
                            </div>

                            <div className="integration-field">
                                <label htmlFor="duesDay">회비 납부일</label>
                                <input
                                    id="duesDay"
                                    name="duesDay"
                                    type="number"
                                    min="1"
                                    max="31"
                                    placeholder="매월 며칠인지 입력"
                                    value={formData.duesDay}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>

                        <div className="integration-form__row">
                            <div className="integration-field">
                                <label htmlFor="lateInterestRate">연체 이자율</label>
                                <input
                                    id="lateInterestRate"
                                    name="lateInterestRate"
                                    type="number"
                                    min="0"
                                    step="0.1"
                                    placeholder="예: 3.5"
                                    value={formData.lateInterestRate}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="integration-field">
                                <label htmlFor="meetingAccountId">공용 계좌</label>
                                <select
                                    id="meetingAccountId"
                                    name="meetingAccountId"
                                    value={formData.meetingAccountId}
                                    onChange={handleChange}
                                    disabled={isLoadingAccounts || accounts.length === 0}
                                    required
                                >
                                    <option value="">계좌를 선택해 주세요</option>
                                    {accounts.map((account) => (
                                        <option key={account.accountId} value={account.accountId}>
                                            {`${account.bankName} ${account.accountNo} · ${formatMoney(account.accountBalance)}`}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {isLoadingAccounts && (
                            <div className="integration-note">계좌 목록을 불러오는 중입니다.</div>
                        )}

                        {!isLoadingAccounts && accounts.length === 0 && (
                            <div className="integration-note">
                                연결할 개인 계좌가 없습니다. 계좌가 없는 상태에서는 모임을 생성할 수 없으니 먼저 계좌를 준비해 주세요.
                            </div>
                        )}

                        <div className="integration-actions">
                            <Button type="submit" disabled={isSubmitDisabled}>
                                {isSubmitting ? '모임 생성 중...' : '모임 생성'}
                            </Button>
                            <Button type="button" variant="ghost" onClick={() => navigate('/groups')}>
                                취소
                            </Button>
                        </div>
                    </form>
                </Card>
            </div>
        </PageShell>
    );
};

export default CreateGroupPage;
