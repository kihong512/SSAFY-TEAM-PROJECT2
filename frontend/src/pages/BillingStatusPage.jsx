import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, ChevronLeft, ChevronRight, Send } from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';
import characterStanding from '../assets/character-standing.png';
import {
    API_PATHS,
    billingGroups,
    getBillingCharges,
    getBillingOverview,
    sendBillingChargeReminder,
    toMonthKey,
} from '../data/billingMockData';
import './BillingStatusPage.css';

const moneyFormatter = new Intl.NumberFormat('ko-KR', {
    style: 'currency',
    currency: 'KRW',
    maximumFractionDigits: 0,
});
const numberFormatter = new Intl.NumberFormat('ko-KR', {
    maximumFractionDigits: 0,
});

const formatMoney = (value) => moneyFormatter.format(Number(value || 0));
const formatNumber = (value) => numberFormatter.format(Number(value || 0));
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const CHARGE_TYPE_LABELS = {
    all: '전체',
    regular: '정기',
    always_on: '상시',
    event: '랜덤',
};

const CHARGE_TYPES = [
    { value: 'all', label: '전체' },
    { value: 'regular', label: '정기' },
    { value: 'always_on', label: '상시' },
    { value: 'event', label: '랜덤' },
];

const safeDate = (value) => {
    if (!value) return null;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const formatDue = (value) => {
    if (!value) return '미정';
    const parsed = safeDate(value);
    if (!parsed) return '미정';
    return `${parsed.getMonth() + 1}/${String(parsed.getDate()).padStart(2, '0')}`;
};

const calcUrgency = (charge) => {
    if (!charge?.dueDate) return { rank: 2, days: Number.POSITIVE_INFINITY };

    const dueDate = safeDate(charge.dueDate);
    if (!dueDate) return { rank: 2, days: Number.POSITIVE_INFINITY };

    const today = new Date();
    const now = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const normalizedDue = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate());
    const days = Math.round((normalizedDue - now) / (1000 * 60 * 60 * 24));

    if (days < 0) return { rank: 0, days: Math.abs(days) };
    return { rank: 1, days };
};

const sortCharges = (charges) => {
    return [...charges].sort((left, right) => {
        const l = calcUrgency(left);
        const r = calcUrgency(right);

        if (l.rank !== r.rank) return l.rank - r.rank;
        if (l.rank === 0 && r.rank === 0 && l.days !== r.days) return r.days - l.days;
        if (l.rank === 1 && r.rank === 1 && l.days !== r.days) return l.days - r.days;

        if (left.unpaidCount !== right.unpaidCount) return right.unpaidCount - left.unpaidCount;

        const leftAmount = Number(left.totalDue || 0);
        const rightAmount = Number(right.totalDue || 0);
        if (leftAmount !== rightAmount) return rightAmount - leftAmount;

        const leftCreated = safeDate(left.createdAt)?.getTime() || 0;
        const rightCreated = safeDate(right.createdAt)?.getTime() || 0;
        return rightCreated - leftCreated;
    });
};

const emptyOverview = (groupId, month) => ({
    groupId,
    month,
    regularSummary: null,
    chargeCountsByType: {
        regular: 0,
        always_on: 0,
        event: 0,
    },
});

const getChargeTypeBadgeClass = (type) => {
    if (type === 'regular') return 'billing-type-regular';
    if (type === 'always_on') return 'billing-type-always';
    return 'billing-type-event';
};

const buildMonthlyHeroSummary = (charges) => {
    if (!Array.isArray(charges) || charges.length === 0) return null;

    const memberMap = new Map();
    let totalDue = 0;
    let totalPaid = 0;

    charges.forEach((charge) => {
        totalDue += Number(charge.totalDue || 0);
        totalPaid += Number(charge.totalPaid || 0);

        (charge.memberStatuses || []).forEach((member) => {
            const key = String(member.memberId);
            const current = memberMap.get(key) || {
                memberId: member.memberId,
                memberName: member.memberName,
                amountDue: 0,
                amountPaid: 0,
            };

            current.amountDue += Number(member.amountDue || 0);
            current.amountPaid += Number(member.amountPaid || 0);
            memberMap.set(key, current);
        });
    });

    const memberStatuses = Array.from(memberMap.values())
        .map((member) => ({
            ...member,
            outstandingAmount: Math.max(Number(member.amountDue || 0) - Number(member.amountPaid || 0), 0),
            status: Number(member.amountPaid || 0) >= Number(member.amountDue || 0) ? 'paid' : 'unpaid',
        }))
        .sort((a, b) => {
            const left = a.status === 'unpaid' ? 0 : 1;
            const right = b.status === 'unpaid' ? 0 : 1;
            if (left !== right) return left - right;
            return (a.memberName || '').localeCompare(b.memberName || '');
        });

    const unpaidCount = memberStatuses.filter((member) => member.status === 'unpaid').length;
    const dueCharge = charges.find((charge) => charge?.dueDate);

    return {
        totalDue,
        totalPaid,
        remainingAmount: Math.max(totalDue - totalPaid, 0),
        totalCount: memberStatuses.length,
        paidCount: memberStatuses.length - unpaidCount,
        unpaidCount,
        dueDate: dueCharge?.dueDate || '',
        memberStatuses,
    };
};

const BillingStatusPage = () => {
    const [searchParams, setSearchParams] = useSearchParams();

    const today = useMemo(() => new Date(), []);
    const defaultGroupId = useMemo(() => (billingGroups.length === 1 ? billingGroups[0].id : null), []);

    const queryGroupId = useMemo(() => {
        const parsed = Number(searchParams.get('groupId'));
        return Number.isInteger(parsed) && billingGroups.some((group) => group.id === parsed)
            ? parsed
            : defaultGroupId || billingGroups[0]?.id || null;
    }, [defaultGroupId, searchParams]);

    const [selectedGroupId, setSelectedGroupId] = useState(queryGroupId);
    const [selectedChargeType, setSelectedChargeType] = useState('all');
    const [currentYear, setCurrentYear] = useState(today.getFullYear());
    const [currentMonth, setCurrentMonth] = useState(today.getMonth() + 1);
    const [isLoading, setIsLoading] = useState(false);
    const [overview, setOverview] = useState(emptyOverview(queryGroupId, toMonthKey(today.getFullYear(), today.getMonth() + 1)));
    const [charges, setCharges] = useState([]);
    const [error, setError] = useState('');
    const [expandedCharges, setExpandedCharges] = useState({});
    const [expandedMemberCharges, setExpandedMemberCharges] = useState({});

    const monthKey = useMemo(() => toMonthKey(currentYear, currentMonth), [currentYear, currentMonth]);
    const group = useMemo(() => billingGroups.find((item) => item.id === selectedGroupId), [selectedGroupId]);
    const monthYearTitle = useMemo(() => `${currentYear}년 ${currentMonth}월`, [currentYear, currentMonth]);

    useEffect(() => {
        if (Number.isInteger(queryGroupId) && queryGroupId !== selectedGroupId) {
            setSelectedGroupId(queryGroupId);
        }
    }, [queryGroupId, selectedGroupId]);

    useEffect(() => {
        const nextParams = new URLSearchParams(searchParams);
        const currentQueryGroup = nextParams.get('groupId');
        const expected = Number.isInteger(selectedGroupId) ? String(selectedGroupId) : null;

        if (expected && currentQueryGroup === expected) return;
        if (expected) {
            nextParams.set('groupId', String(selectedGroupId));
            setSearchParams(nextParams, { replace: true });
        } else if (currentQueryGroup) {
            nextParams.delete('groupId');
            setSearchParams(nextParams, { replace: true });
        }
    }, [searchParams, selectedGroupId, setSearchParams]);

    const showMessage = (message, timeoutMs = 1400) => {
        setError(message);
        if (timeoutMs > 0) {
            window.setTimeout(() => setError(''), timeoutMs);
        }
    };

    const shiftMonth = (offset) => {
        const next = new Date(currentYear, currentMonth - 1 + offset, 1);
        setCurrentYear(next.getFullYear());
        setCurrentMonth(next.getMonth() + 1);
    };

    const loadBillingData = useCallback(async () => {
        setIsLoading(true);
        setError('');

        if (!selectedGroupId) {
            setOverview(emptyOverview(null, monthKey));
            setCharges([]);
            setExpandedCharges({});
            setExpandedMemberCharges({});
            setIsLoading(false);
            return;
        }

        try {
            const [overviewData, chargeData] = await Promise.all([
                getBillingOverview(selectedGroupId, monthKey),
                getBillingCharges(selectedGroupId, monthKey, 'all'),
            ]);

            setOverview(overviewData || emptyOverview(selectedGroupId, monthKey));
            setCharges(Array.isArray(chargeData) ? chargeData : []);
            setExpandedCharges({});
            setExpandedMemberCharges({});
        } catch (e) {
            setError(e?.message || '납부 현황을 가져오지 못했습니다.');
            setOverview(emptyOverview(selectedGroupId, monthKey));
            setCharges([]);
            setExpandedCharges({});
            setExpandedMemberCharges({});
        } finally {
            setIsLoading(false);
        }
    }, [monthKey, selectedGroupId]);

    useEffect(() => {
        loadBillingData();
    }, [loadBillingData]);

    const chargeCounts = useMemo(() => overview?.chargeCountsByType || {
        regular: 0,
        always_on: 0,
        event: 0,
    }, [overview]);

    const allChargesSorted = useMemo(() => sortCharges(charges), [charges]);

    const filteredCharges = useMemo(() => (
        selectedChargeType === 'all'
            ? allChargesSorted
            : allChargesSorted.filter((charge) => charge.type === selectedChargeType)
    ), [allChargesSorted, selectedChargeType]);

    const hasMonthCharges = allChargesSorted.length > 0;
    const monthlyHeroSummary = useMemo(() => buildMonthlyHeroSummary(allChargesSorted), [allChargesSorted]);
    const heroDueDate = safeDate(monthlyHeroSummary?.dueDate);
    const heroDday = useMemo(() => {
        if (!heroDueDate) return '미정';
        const now = new Date();
        const todayOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const dueOnly = new Date(heroDueDate.getFullYear(), heroDueDate.getMonth(), heroDueDate.getDate());
        const delta = Math.round((dueOnly - todayOnly) / (1000 * 60 * 60 * 24));

        if (delta > 0) return `D-${delta}`;
        if (delta === 0) return 'D-Day';
        return `D+${Math.abs(delta)}`;
    }, [heroDueDate]);

    const heroRate = useMemo(() => {
        if (!monthlyHeroSummary) return 0;
        const totalDue = Number(monthlyHeroSummary.totalDue || 0);
        if (totalDue === 0) return 0;
        return Math.round((Number(monthlyHeroSummary.totalPaid || 0) / totalDue) * 100);
    }, [monthlyHeroSummary]);

    const handleGroupChange = (event) => {
        const nextGroupId = Number(event.target.value);
        setSelectedGroupId(nextGroupId);
    };

    const handleReminder = async (chargeId, memberId, memberName = '해당 회원') => {
        if (!selectedGroupId) return;
        try {
            await sendBillingChargeReminder(selectedGroupId, chargeId, memberId);
            showMessage(`${memberName}님에게 리마인드가 전송되었습니다.`);
        } catch (e) {
            setError(e?.message || '리마인드 전송에 실패했습니다.');
        }
    };

    const toggleChargeExpand = (chargeId) => {
        setExpandedCharges((prev) => ({ ...prev, [chargeId]: !prev[chargeId] }));
    };

    const toggleMemberExpand = (chargeId) => {
        setExpandedMemberCharges((prev) => ({ ...prev, [chargeId]: !prev[chargeId] }));
    };

    const resolveChargeOverview = (charge) => {
        const memberStatuses = [...(charge.memberStatuses || [])].sort((a, b) => {
            const left = a.status === 'unpaid' ? 0 : 1;
            const right = b.status === 'unpaid' ? 0 : 1;
            if (left !== right) return left - right;
            return (a.memberName || '').localeCompare(b.memberName || '');
        });

        const transactions = (charge.transactions || [])
            .filter((transaction) => transaction.status === 'paid')
            .sort((a, b) => {
                if (a.date !== b.date) return b.date.localeCompare(a.date);
                return (b.time || '00:00').localeCompare(a.time || '00:00');
            });

        const grouped = {};
        transactions.forEach((tx) => {
            const day = tx.date || '--';
            if (!grouped[day]) grouped[day] = [];
            grouped[day].push(tx);
        });

        const transactionDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));
        const totalCount = Number(charge.unpaidCount || 0) + Number(charge.paidCount || 0);
        const paidRate = totalCount === 0 ? 0 : clamp(Math.round((Number(charge.paidCount || 0) / totalCount) * 100), 0, 100);
        const mainAmount = charge.type === 'always_on' ? Number(charge.remainingAmount || 0) : Number(charge.totalDue || 0);

        return {
            memberStatuses,
            transactions,
            grouped,
            transactionDates,
            paidRate,
            totalCount,
            mainAmount,
        };
    };

    return (
        <div className="billing-status-page">
            <div className="billing-dynamic-sticky-header">
                <div className="billing-sticky-title">
                    {group?.name || '그룹 미선택'}
                    <ChevronDown size={20} />
                </div>
                <div className="billing-sticky-actions">
                    <NotificationDropdown />
                    <GroupContextMenu groupId={selectedGroupId} groupName={group?.name || '한강 나들이 모임'} />
                </div>
            </div>

            <div className="billing-page-actions billing-desktop-only-flex">
                <NotificationDropdown />
                <GroupContextMenu groupId={selectedGroupId} groupName={group?.name || '한강 나들이 모임'} />
            </div>

            {error && (
                <Card className="billing-status-inline-message" role="alert">
                    {error}
                </Card>
            )}

            {isLoading ? (
                <Card className="billing-status-inline-message">납부 현황을 불러오는 중입니다.</Card>
            ) : !hasMonthCharges ? (
                <Card className="billing-empty-card">
                    <h2>{group?.name || '선택한 그룹'}의 {monthKey} 청구 건이 없습니다.</h2>
                    <p>해당 월에 정기/상시/랜덤 청구 데이터가 없습니다.</p>
                    <p className="billing-endpoint-note">
                        API 연동 예정: {API_PATHS.overview(selectedGroupId || 0, monthKey)}
                    </p>
                </Card>
            ) : (
                <div className="billing-content-wrapper">
                    <section className="dashboard-main-card">
                        <div className="billing-hero-top">
                            <div className="billing-top-title">
                                {billingGroups.length > 1 ? (
                                    <>
                                        <div className="billing-hero-group-select-wrap">
                                            <select
                                                value={selectedGroupId || ''}
                                                onChange={handleGroupChange}
                                                className="billing-group-title-select"
                                            >
                                                {billingGroups.map((item) => (
                                                    <option key={item.id} value={item.id}>
                                                        {item.name}
                                                    </option>
                                                ))}
                                            </select>
                                            <span className="billing-hero-caret" aria-hidden="true">
                                                <ChevronDown size={14} />
                                            </span>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <span className="billing-group-title-mobile">{group?.name || '그룹 미선택'}</span>
                                        <ChevronDown size={22} />
                                    </>
                                )}
                                <div className="billing-month-switch">
                                    <button className="billing-month-btn" type="button" onClick={() => shiftMonth(-1)}>
                                        <ChevronLeft size={16} />
                                    </button>
                                    <span className="billing-month-label">{monthYearTitle}</span>
                                    <button className="billing-month-btn" type="button" onClick={() => shiftMonth(1)}>
                                        <ChevronRight size={16} />
                                    </button>
                                </div>
                            </div>
                            {/* <span className="info-badge">{heroDday || '다음 회비 납부 미정'}</span> */}
                        </div>

                        <div className="balance-info">
                            <div className="balance-label">이번 달 회비</div>
                            {monthlyHeroSummary ? (
                                <>
                                    <div className="balance-amount">
                                        {formatNumber(monthlyHeroSummary.totalPaid || 0)}
                                    </div>
                                    <div className="billing-monthly-summary-row">
                                        <div className="monthly-fee">
                                            청구 건수 {monthlyHeroSummary.totalCount}개 · 미납 {monthlyHeroSummary.unpaidCount}개
                                        </div>
                                        <p className="billing-hero-progress-text">
                                            {formatNumber(monthlyHeroSummary.totalPaid || 0)} / {formatNumber(monthlyHeroSummary.totalDue || 0)}
                                        </p>
                                    </div>
                                    <div className="billing-progress-track">
                                        <div className="billing-progress-fill" style={{ width: `${clamp(heroRate, 0, 100)}%` }} />
                                    </div>
                                </>
                            ) : (
                                <p className="billing-hero-empty">이번 달 회비가 없습니다.</p>
                            )}


                        </div>

                        <div className="card-illustration" aria-hidden="true">
                            <img className="character-standing" src={characterStanding} alt="" />
                        </div>
                    </section>

                    <div className="billing-scrollable-widgets-wrapper">
                        <section className="billing-filter-section" aria-label="청구 타입 필터">
                            <div className="billing-filter-chips">
                                {CHARGE_TYPES.map((type) => (
                                    <button
                                        type="button"
                                        key={type.value}
                                        className={selectedChargeType === type.value ? 'active' : ''}
                                        onClick={() => setSelectedChargeType(type.value)}
                                    >
                                        <span>{CHARGE_TYPE_LABELS[type.value]}</span>
                                        <strong>
                                            {type.value === 'all'
                                                ? allChargesSorted.length
                                                : chargeCounts[type.value] || 0}
                                        </strong>
                                    </button>
                                ))}
                            </div>
                        </section>

                        {filteredCharges.length === 0 ? (
                            <Card className="billing-empty-card">
                                <h2>해당 타입의 청구 건이 없습니다.</h2>
                                <p>상단에서 타입을 변경하거나 월을 이동해 보세요.</p>
                            </Card>
                        ) : (
                            <section className="billing-charges-list">
                                {filteredCharges.map((charge) => {
                                    const detail = resolveChargeOverview(charge);
                                    const isExpanded = expandedCharges[charge.id];
                                    const isMemberExpanded = expandedMemberCharges[charge.id];

                                    return (
                                        <Card key={charge.id} className="billing-charge-card">
                                            <div className="billing-charge-top-row">
                                                <span className={`billing-type-badge ${getChargeTypeBadgeClass(charge.type)}`}>
                                                    {CHARGE_TYPE_LABELS[charge.type]}
                                                </span>
                                                <h3>{charge.title}</h3>
                                                <span className="billing-charge-due">마감일 {formatDue(charge.dueDate)}</span>
                                            </div>

                                            <div className="billing-charge-stats">
                                                <div className="billing-stat-item">
                                                    <p>{charge.type === 'always_on' ? '현재 미납 잔액' : '이번 달 금액'}</p>
                                                    <strong>{formatMoney(detail.mainAmount)}</strong>
                                                </div>
                                                <div className="billing-stat-item">
                                                    <p>이 달 발생분</p>
                                                    <strong>{formatMoney(Number(charge.totalDue || 0))}</strong>
                                                </div>
                                                <div className="billing-stat-item">
                                                    <p>납부율</p>
                                                    <strong>{detail.paidRate}%</strong>
                                                </div>
                                                <div className="billing-stat-item">
                                                    <p>대상 인원</p>
                                                    <strong>{detail.totalCount}명</strong>
                                                </div>
                                            </div>

                                            <div className="billing-charge-progress-wrap">
                                                <div className="billing-charge-progress-head">
                                                    <span>납부율</span>
                                                    <span>{detail.paidRate}%</span>
                                                </div>
                                                <div className="billing-charge-progress-track">
                                                    <div
                                                        className="billing-charge-progress-fill"
                                                        style={{ width: `${clamp(detail.paidRate, 0, 100)}%` }}
                                                    />
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                className="billing-member-expand-btn"
                                                onClick={() => toggleMemberExpand(charge.id)}
                                            >
                                                납부 현황 {isMemberExpanded ? '접기' : '열기'} · {detail.memberStatuses.length}명
                                            </button>

                                            {isMemberExpanded && (
                                                <ul className="billing-charge-members">
                                                    {detail.memberStatuses.map((member) => {
                                                        return (
                                                            <li key={member.memberId} className="billing-charge-member-item">
                                                                <div className="billing-member-avatar-wrap">
                                                                    <Avatar name={member.memberName} size="sm" className="billing-member-avatar" />
                                                                    <span className={`billing-member-status-dot ${member.status}`} aria-hidden="true" />
                                                                </div>
                                                                <div className="billing-charge-member-main">
                                                                    <p className="billing-charge-member-name">{member.memberName}</p>
                                                                    <p className="billing-charge-member-status">
                                                                        {member.status === 'paid' ? '납부완료' : '미납'}
                                                                    </p>
                                                                </div>
                                                                {member.status !== 'paid' && (
                                                                    <div className="billing-charge-member-actions">
                                                                        <Button
                                                                            variant="outline"
                                                                            size="sm"
                                                                            onClick={() => handleReminder(charge.id, member.memberId, member.memberName)}
                                                                        >
                                                                            <Send size={14} />
                                                                            리마인드
                                                                        </Button>
                                                                    </div>
                                                                )}
                                                            </li>
                                                        );
                                                    })}
                                                </ul>
                                            )}

                                            <button
                                                type="button"
                                                className="billing-transaction-expand-btn"
                                                onClick={() => toggleChargeExpand(charge.id)}
                                            >
                                                거래 내역 {isExpanded ? '접기' : '열기'} · {detail.transactions.length}건
                                            </button>

                                            {isExpanded && (
                                                <div className="billing-transaction-section">
                                                    {detail.transactions.length === 0 ? (
                                                        <div className="billing-empty-inline-item">아직 거래된 내역이 없습니다.</div>
                                                    ) : (
                                                        <div className="billing-date-groups">
                                                            {detail.transactionDates.map((date) => (
                                                                <section key={date} className="billing-date-group">
                                                                    <h4>{date}</h4>
                                                                    <ul className="billing-transaction-list">
                                                                        {detail.grouped[date].map((transaction) => {
                                                                            return (
                                                                                <li key={transaction.id} className={`billing-transaction-row ${transaction.status}`}>
                                                                                    <Avatar size="sm" name={transaction.memberName} />
                                                                                    <div className="billing-transaction-info">
                                                                                        <p>{transaction.memberName}</p>
                                                                                        <span>
                                                                                            {transaction.time || '--'} · {transaction.memo || '메모 없음'}
                                                                                        </span>
                                                                                    </div>
                                                                                    <div className="billing-transaction-right">
                                                                                        <strong>{formatMoney(transaction.amount || 0)}</strong>
                                                                                        <span className={`status-chip ${transaction.status}`}>
                                                                                            {transaction.status === 'paid' ? '완료' : '미납'}
                                                                                        </span>
                                                                                    </div>
                                                                                </li>
                                                                            );
                                                                        })}
                                                                    </ul>
                                                                </section>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </Card>
                                    );
                                })}
                            </section>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default BillingStatusPage;
