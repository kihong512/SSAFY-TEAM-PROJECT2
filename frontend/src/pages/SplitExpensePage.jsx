import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { createSettlement } from '../api/fees';
import { getMeetingDetail, getMeetingMembers } from '../api/meetings';
import { formatMoney, formatNumber } from '../lib/formatters';

const SPLIT_MODES = [
    { value: 'EQUAL', label: '균등 분배' },
    { value: 'RANDOM', label: '랜덤 분배' },
    { value: 'RESCUE', label: '구제 분배' },
];

function generateRandomAllocations(memberIds, totalAmount) {
    if (memberIds.length === 0 || totalAmount <= 0) {
        return {};
    }

    let remaining = totalAmount;
    const allocations = {};

    memberIds.forEach((memberId, index) => {
        const membersLeft = memberIds.length - index;

        if (membersLeft === 1) {
            allocations[memberId] = remaining;
            return;
        }

        const maxForThisMember = remaining - (membersLeft - 1);
        const nextAmount = Math.max(1, Math.floor(Math.random() * maxForThisMember));
        allocations[memberId] = nextAmount;
        remaining -= nextAmount;
    });

    return allocations;
}

const SplitExpensePage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [meetingName, setMeetingName] = useState('');
    const [members, setMembers] = useState([]);
    const [splitMode, setSplitMode] = useState('EQUAL');
    const [amount, setAmount] = useState('');
    const [description, setDescription] = useState('');
    const [selectedMemberIds, setSelectedMemberIds] = useState([]);
    const [rescueMemberIds, setRescueMemberIds] = useState([]);
    const [randomAllocations, setRandomAllocations] = useState({});
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [successResult, setSuccessResult] = useState(null);

    useEffect(() => {
        let isMounted = true;

        async function loadMembers() {
            setIsLoading(true);
            setErrorMessage('');

            try {
                const [detailResponse, membersResponse] = await Promise.all([
                    getMeetingDetail(id),
                    getMeetingMembers(id),
                ]);

                if (!isMounted) {
                    return;
                }

                const nextMembers = Array.isArray(membersResponse) ? membersResponse : [];
                setMeetingName(detailResponse?.title || '');
                setMembers(nextMembers);
                setSelectedMemberIds(
                    nextMembers.map((member) => Number(member.meetingMemberId ?? member.userId)),
                );
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error.message || '정산 대상 멤버를 불러오지 못했습니다.');
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        loadMembers();

        return () => {
            isMounted = false;
        };
    }, [id]);

    const numericAmount = Number(amount || 0);
    const selectedMembers = useMemo(
        () =>
            members.filter((member) =>
                selectedMemberIds.includes(Number(member.meetingMemberId ?? member.userId)),
            ),
        [members, selectedMemberIds],
    );

    useEffect(() => {
        setSuccessResult(null);
    }, [amount, description, rescueMemberIds, selectedMemberIds, splitMode]);

    useEffect(() => {
        if (splitMode !== 'RANDOM') {
            return;
        }

        if (numericAmount <= 0 || selectedMemberIds.length === 0) {
            setRandomAllocations({});
            return;
        }

        setRandomAllocations((prev) => {
            if (Object.keys(prev).length > 0) {
                return prev;
            }
            return generateRandomAllocations(selectedMemberIds, numericAmount);
        });
    }, [numericAmount, selectedMemberIds, splitMode]);

    const previewAllocations = useMemo(() => {
        if (selectedMemberIds.length === 0 || numericAmount <= 0) {
            return {};
        }

        if (splitMode === 'RANDOM') {
            return randomAllocations;
        }

        const allocations = {};

        if (splitMode === 'RESCUE') {
            const payableMemberIds = selectedMemberIds.filter((memberId) => !rescueMemberIds.includes(memberId));
            const baseAmount = payableMemberIds.length > 0
                ? Math.floor(numericAmount / payableMemberIds.length)
                : 0;
            let remainder = payableMemberIds.length > 0 ? numericAmount % payableMemberIds.length : 0;

            selectedMemberIds.forEach((memberId) => {
                if (rescueMemberIds.includes(memberId)) {
                    allocations[memberId] = 0;
                    return;
                }

                allocations[memberId] = baseAmount + (remainder > 0 ? 1 : 0);
                if (remainder > 0) {
                    remainder -= 1;
                }
            });

            return allocations;
        }

        const baseAmount = Math.floor(numericAmount / selectedMemberIds.length);
        let remainder = numericAmount % selectedMemberIds.length;

        selectedMemberIds.forEach((memberId) => {
            allocations[memberId] = baseAmount + (remainder > 0 ? 1 : 0);
            if (remainder > 0) {
                remainder -= 1;
            }
        });

        return allocations;
    }, [numericAmount, randomAllocations, rescueMemberIds, selectedMemberIds, splitMode]);

    const handleMemberToggle = (memberId) => {
        setSelectedMemberIds((prev) =>
            prev.includes(memberId)
                ? prev.filter((item) => item !== memberId)
                : [...prev, memberId],
        );

        setRescueMemberIds((prev) => prev.filter((item) => item !== memberId));
    };

    const handleRescueToggle = (memberId) => {
        setRescueMemberIds((prev) =>
            prev.includes(memberId)
                ? prev.filter((item) => item !== memberId)
                : [...prev, memberId],
        );
    };

    const rerollRandomAllocations = () => {
        setRandomAllocations(generateRandomAllocations(selectedMemberIds, numericAmount));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setIsSubmitting(true);
        setErrorMessage('');
        setSuccessResult(null);

        try {
            const payload = {
                totalAmount: numericAmount,
                description: description.trim(),
                type: splitMode,
                targetMemberIds: selectedMemberIds,
                memberAmounts:
                    splitMode === 'RANDOM'
                        ? selectedMemberIds.map((memberId) => ({
                              memberId,
                              amount: Number(previewAllocations[memberId] || 0),
                          }))
                        : null,
                rescueMemberIds: splitMode === 'RESCUE' ? rescueMemberIds : null,
            };

            const response = await createSettlement(id, payload);
            setSuccessResult(response);
        } catch (error) {
            setErrorMessage(error.message || '정산 요청을 생성하지 못했습니다.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const isInvalidRescueSelection =
        splitMode === 'RESCUE'
        && rescueMemberIds.length >= selectedMemberIds.length
        && selectedMemberIds.length > 0;

    const randomTotal = useMemo(
        () =>
            Object.values(previewAllocations).reduce(
                (sum, current) => sum + Number(current || 0),
                0,
            ),
        [previewAllocations],
    );

    const isSubmitDisabled =
        isLoading
        || isSubmitting
        || !description.trim()
        || numericAmount <= 0
        || selectedMemberIds.length === 0
        || isInvalidRescueSelection
        || (splitMode === 'RANDOM' && randomTotal !== numericAmount);

    return (
        <PageShell
            title="정산 만들기"
            backTo={`/groups/${id}`}
            actions={(
                <>
                    <NotificationDropdown />
                    <GroupContextMenu groupId={id} groupName={meetingName} />
                </>
            )}
        >
            <div className="integration-stack">
                {errorMessage && <div className="integration-error">{errorMessage}</div>}

                <Card className="integration-card">
                    <div className="integration-card__header">
                        <div>
                            <h2 className="integration-card__title">{meetingName || '정산 대상 모임'}</h2>
                            <p className="integration-card__description">
                                `EQUAL`, `RANDOM`, `RESCUE` 타입을 그대로 백엔드에 전달합니다.
                            </p>
                        </div>
                    </div>

                    <div className="integration-inline">
                        {SPLIT_MODES.map((mode) => (
                            <button
                                key={mode.value}
                                type="button"
                                className={splitMode === mode.value ? 'integration-chip' : 'integration-chip integration-chip--muted'}
                                onClick={() => setSplitMode(mode.value)}
                            >
                                {mode.label}
                            </button>
                        ))}
                    </div>
                </Card>

                <Card className="integration-card">
                    <form className="integration-form" onSubmit={handleSubmit}>
                        <div className="integration-form__row">
                            <div className="integration-field">
                                <label htmlFor="amount">총 정산 금액</label>
                                <input
                                    id="amount"
                                    type="number"
                                    min="0"
                                    value={amount}
                                    onChange={(event) => setAmount(event.target.value.replace(/[^0-9]/g, ''))}
                                    placeholder="예: 60000"
                                />
                            </div>
                            <div className="integration-field">
                                <label htmlFor="description">정산 설명</label>
                                <input
                                    id="description"
                                    value={description}
                                    onChange={(event) => setDescription(event.target.value)}
                                    placeholder="예: 저녁 식사 정산"
                                />
                            </div>
                        </div>

                        {splitMode === 'RANDOM' && (
                            <div className="integration-actions">
                                <Button type="button" variant="outline" onClick={rerollRandomAllocations}>
                                    랜덤 다시 분배
                                </Button>
                                <span className="integration-muted">
                                    합계 {formatMoney(randomTotal)} / 목표 {formatMoney(numericAmount)}
                                </span>
                            </div>
                        )}

                        {isInvalidRescueSelection && (
                            <div className="integration-error">
                                구제 분배에서는 최소 1명 이상은 부담 대상으로 남아 있어야 합니다.
                            </div>
                        )}

                        <div className="integration-actions">
                            <Button type="submit" disabled={isSubmitDisabled}>
                                {isSubmitting ? '정산 생성 중...' : '정산 요청 만들기'}
                            </Button>
                            {successResult && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => navigate(`/billing?groupId=${id}`)}
                                >
                                    납부 현황으로 이동
                                </Button>
                            )}
                        </div>
                    </form>
                </Card>

                <div className="integration-grid integration-grid--2">
                    <Card className="integration-card">
                        <h3 className="integration-card__title">정산 대상 멤버</h3>
                        {isLoading && <div className="integration-note">멤버 정보를 불러오는 중입니다.</div>}

                        {!isLoading && members.length === 0 && (
                            <div className="integration-empty">정산 대상 멤버가 없습니다.</div>
                        )}

                        {!isLoading && members.length > 0 && (
                            <div className="integration-list">
                                {members.map((member) => {
                                    const memberId = Number(member.meetingMemberId ?? member.userId);
                                    const isSelected = selectedMemberIds.includes(memberId);
                                    const isRescued = rescueMemberIds.includes(memberId);

                                    return (
                                        <div key={memberId} className="integration-list-item">
                                            <div className="integration-list-item__content">
                                                <strong className="integration-list-item__title">{member.userName}</strong>
                                                <span className="integration-list-item__meta">{member.role}</span>
                                            </div>
                                            <div className="integration-actions">
                                                <Button
                                                    type="button"
                                                    variant={isSelected ? 'outline' : 'ghost'}
                                                    size="sm"
                                                    onClick={() => handleMemberToggle(memberId)}
                                                >
                                                    {isSelected ? '선택됨' : '선택'}
                                                </Button>
                                                {splitMode === 'RESCUE' && isSelected && (
                                                    <Button
                                                        type="button"
                                                        variant={isRescued ? 'outline' : 'ghost'}
                                                        size="sm"
                                                        onClick={() => handleRescueToggle(memberId)}
                                                    >
                                                        {isRescued ? '구제됨' : '구제'}
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </Card>

                    <Card className="integration-card">
                        <h3 className="integration-card__title">분배 미리보기</h3>
                        {selectedMembers.length === 0 || numericAmount <= 0 ? (
                            <div className="integration-empty">금액과 대상 멤버를 먼저 선택해 주세요.</div>
                        ) : (
                            <div className="integration-list">
                                {selectedMembers.map((member) => {
                                    const memberId = Number(member.meetingMemberId ?? member.userId);
                                    const previewAmount = Number(previewAllocations[memberId] || 0);

                                    return (
                                        <div key={memberId} className="integration-list-item">
                                            <div className="integration-list-item__content">
                                                <strong className="integration-list-item__title">{member.userName}</strong>
                                                <span className="integration-list-item__meta">
                                                    {splitMode === 'RESCUE' && rescueMemberIds.includes(memberId)
                                                        ? '구제 대상'
                                                        : SPLIT_MODES.find((mode) => mode.value === splitMode)?.label}
                                                </span>
                                            </div>
                                            <strong className="integration-list-item__value">
                                                {formatMoney(previewAmount)}
                                            </strong>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {successResult && (
                            <div className="integration-note">
                                정산 이벤트 {successResult.feeEventId}번이 생성되었습니다. 멤버별 배정 {successResult.memberFees?.length || 0}건
                            </div>
                        )}
                    </Card>
                </div>
            </div>
        </PageShell>
    );
};

export default SplitExpensePage;
