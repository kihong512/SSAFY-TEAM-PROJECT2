import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, CreditCard, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { cancelAutoTransfer, getAutoTransfers } from '../api/autotransfers';
import { formatMoney } from '../lib/formatters';

const AutoTransferPage = () => {
    const navigate = useNavigate();
    const [autoTransfers, setAutoTransfers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const [cancellingId, setCancellingId] = useState(null);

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

    const activeCount = useMemo(
        () => autoTransfers.filter((item) => item.status === 'ACTIVE').length,
        [autoTransfers],
    );

    const handleCancel = async (autoTransferId) => {
        if (!window.confirm('자동이체를 해제하시겠습니까?')) {
            return;
        }

        setCancellingId(autoTransferId);
        setErrorMessage('');

        try {
            await cancelAutoTransfer(autoTransferId);
            setAutoTransfers((prev) => prev.filter((item) => item.autoTransferId !== autoTransferId));
        } catch (error) {
            setErrorMessage(error.message || '자동이체를 해제하지 못했습니다.');
        } finally {
            setCancellingId(null);
        }
    };

    return (
        <PageShell title="자동이체 관리" backTo="/profile">
            <div className="integration-stack">
                {errorMessage && <div className="integration-error">{errorMessage}</div>}

                <Card className="integration-card">
                    <div className="integration-card__header">
                        <div>
                            <h2 className="integration-card__title">등록된 자동이체</h2>
                            <p className="integration-card__description">
                                실제 `/api/v1/auto-transfers` 응답으로 목록을 표시하고 해제할 수 있습니다.
                            </p>
                        </div>
                        <Button type="button" onClick={() => navigate('/profile/auto-transfer/setup')}>
                            새 자동이체 등록
                        </Button>
                    </div>

                    <div className="integration-stats">
                        <div className="integration-stat">
                            <span className="integration-stat__label">등록 건수</span>
                            <strong className="integration-stat__value">{autoTransfers.length}건</strong>
                        </div>
                        <div className="integration-stat">
                            <span className="integration-stat__label">활성 건수</span>
                            <strong className="integration-stat__value">{activeCount}건</strong>
                        </div>
                    </div>
                </Card>

                <Card className="integration-card">
                    {isLoading && <div className="integration-note">자동이체 목록을 불러오는 중입니다.</div>}

                    {!isLoading && autoTransfers.length === 0 && (
                        <div className="integration-empty">등록된 자동이체가 없습니다.</div>
                    )}

                    {!isLoading && autoTransfers.length > 0 && (
                        <div className="integration-list">
                            {autoTransfers.map((item) => (
                                <div key={item.autoTransferId} className="integration-list-item">
                                    <div className="integration-list-item__content">
                                        <div className="integration-inline">
                                            <span className="integration-chip">
                                                {item.meetingName || '직접 입력'}
                                            </span>
                                            <span className={item.status === 'ACTIVE' ? 'integration-chip' : 'integration-chip integration-chip--muted'}>
                                                {item.status}
                                            </span>
                                        </div>
                                        <strong className="integration-list-item__title">
                                            {item.depositBankName} {item.depositAccount}
                                        </strong>
                                        <span className="integration-list-item__meta">
                                            출금 계좌 {item.withdrawalAccount}
                                        </span>
                                        <span className="integration-list-item__meta">
                                            다음 실행일 {item.nextTransferDate}
                                        </span>
                                    </div>
                                    <div className="integration-list-item__content" style={{ alignItems: 'flex-end' }}>
                                        <strong className="integration-list-item__value">{formatMoney(item.amount)}</strong>
                                        <span className="integration-list-item__meta">매월 {item.transferDay}일</span>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleCancel(item.autoTransferId)}
                                            disabled={cancellingId === item.autoTransferId}
                                        >
                                            <Trash2 size={16} />
                                            {cancellingId === item.autoTransferId ? '해제 중...' : '해제'}
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>
            </div>
        </PageShell>
    );
};

export default AutoTransferPage;
