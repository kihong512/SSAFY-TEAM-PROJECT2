import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Scale, Shuffle, LifeBuoy, Check, Edit3, Loader2 } from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import './SplitExpensePage.css';
import { createSettlement } from '../api/fees';
import { getMeetingDetail, getMeetingMembers } from '../api/meetings';

// Assets
import characterSitting from '../assets/character-sitting.png';
import charRouletteBlue from '../assets/char-roulette-blue.png';
import charRoulettePink from '../assets/char-roulette-pink.png';

const MEMBER_COLORS = ['#FFD1B3', '#FFDFCC', '#FFEBE0', '#FFF8F5', '#FFC4A3', '#FCD5CE'];
const MEMBER_AVATARS = ['😀', '😎', '🥳', '🤓', '🦁', '🐰', '🐻', '🐱'];

function decorateMembers(rawMembers) {
    return rawMembers.map((member, index) => ({
        id: Number(member.meetingMemberId ?? member.userId),
        name: member.userName || member.name || `멤버 ${index + 1}`,
        avatar: MEMBER_AVATARS[index % MEMBER_AVATARS.length],
        color: MEMBER_COLORS[index % MEMBER_COLORS.length],
        amount: 0,
    }));
}

const MEMBERS = [
    { id: 1, name: '김민수', avatar: '👨‍💼', color: '#FFD1B3', amount: 18000, desc: '성공할 종결!' },
    { id: 2, name: '박준서', avatar: '👨‍🎨', color: '#FFDFCC', amount: 12000, desc: '1인 최대 부담' },
    { id: 3, name: '이서연', avatar: '👩‍🎓', color: '#FFEBE0', amount: 10000, desc: '안정적인 분배' },
    { id: 4, name: '정다은', avatar: '👱‍♀️', color: '#FFF8F5', amount: 10000, desc: '안정적인 분배' },
    { id: 5, name: '최민호', avatar: '👨‍💻', color: '#FFC4A3', amount: 10000, desc: '안정적인 분배' },
];

const SplitExpensePage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const extraActions = [];
    const amountInputRef = useRef(null);
    const [meetingName, setMeetingName] = useState('모임');
    const [members, setMembers] = useState([]);
    const [errorMessage, setErrorMessage] = useState('');

    // Core State
    const [splitMode, setSplitMode] = useState('RANDOM'); // 'EQUAL', 'RANDOM', 'RESCUE'
    const [amount, setAmount] = useState(60000);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

    const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);

    // Random (Roulette) State
    const [isSpinning, setIsSpinning] = useState(false);
    const [rotation, setRotation] = useState(0);
    const [spinTransition, setSpinTransition] = useState('none');
    const [showParticles, setShowParticles] = useState(false);
    const [randomSplits, setRandomSplits] = useState([]);

    // Rescue State (Manual Selection)
    const [exemptMembers, setExemptMembers] = useState([]);

    // Equal State (Animation triggers)
    const [isCalculatingEqual, setIsCalculatingEqual] = useState(false);
    const [hasCalculatedEqual, setHasCalculatedEqual] = useState(false);

    // Reset equal split result when amount or members change
    useEffect(() => {
        setHasCalculatedEqual(false);
        setSaveStatus(null);
    }, [amount, members.length]);

    // Saving state
    const [isSaving, setIsSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState(null); // 'success', 'error'

    // Mobile specific view state
    const [mobileActiveView, setMobileActiveView] = useState('HUB'); // 'HUB' or 'RESULTS'

    // Responsive listener
    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 1024);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        let isMounted = true;

        async function loadMeetingData() {
            try {
                const [detailResponse, membersResponse] = await Promise.all([
                    getMeetingDetail(id),
                    getMeetingMembers(id),
                ]);

                if (!isMounted) {
                    return;
                }

                const decoratedMembers = decorateMembers(
                    Array.isArray(membersResponse) ? membersResponse : [],
                );

                setMeetingName(detailResponse?.title || '모임');
                setMembers(decoratedMembers);
                setExemptMembers([]);
                setRandomSplits([]);
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error.message || '정산할 멤버를 불러오지 못했습니다.');
                }
            }
        }

        loadMeetingData();

        return () => {
            isMounted = false;
        };
    }, [id]);



    // Global Pricing Logic
    const memberIds = useMemo(() => members.map((member) => member.id), [members]);

    const getMemberDisplayAmount = (m) => {
        if (splitMode === 'EQUAL') {
            return members.length > 0 ? Math.floor(amount / members.length) : 0;
        }
        if (splitMode === 'RESCUE') {
            const payingCount = members.length - exemptMembers.length;
            if (exemptMembers.includes(m.id)) return 0;
            return payingCount > 0 ? Math.floor(amount / payingCount) : 0;
        }
        if (splitMode === 'RANDOM') {
            if (randomSplits.length === 0) return 0;
            const splitData = randomSplits.find(rs => rs.id === m.id);
            return splitData ? splitData.amount : 0;
        }
        return m.amount; // default/random static fallback
    };

    const MODES = [
        { id: 'EQUAL', label: '균등 N빵', desc: '1/N으로 정확하게 나누기', icon: <Scale size={22} /> },
        { id: 'RANDOM', label: '랜덤 N빵', desc: '운명에 맡기는 무작위 분배', icon: <Shuffle size={22} /> },
        { id: 'RESCUE', label: 'N명 구제', desc: '정산에서 특정 인원 제외', icon: <LifeBuoy size={22} /> }
    ];

    // --- Action Handlers ---

    const handleSpinRoulette = () => {
        if (isSpinning) return;
        setIsSpinning(true);
        setShowParticles(true);

        // Roulette Animation Logic
        const duration = 4000; // 4 seconds spin
        const baseRotations = 360 * (10 + Math.floor(Math.random() * 5)); // 10-15 rotations
        const randomExtra = Math.floor(Math.random() * 360);
        const totalDegrees = baseRotations + randomExtra;

        // Step 1: Enable transition first
        setSpinTransition('transform 4s cubic-bezier(0.1, 0, 0, 1)');

        // Step 2: After transition is applied in the DOM, update rotation
        setTimeout(() => {
            setRotation(prev => prev + totalDegrees);
        }, 50);

        // Random Split Calculation
        let splits = [];
        let remainingAmount = amount;
        const minPercentage = 0.05; // 5% minimum

        for (let i = 0; i < members.length - 1; i++) {
            const maxPercentForThis = (remainingAmount / amount) - (minPercentage * (members.length - 1 - i));
            let randomPercent = minPercentage + Math.random() * (maxPercentForThis - minPercentage);
            // Bias slightly to avoid completely wild splits
            randomPercent = Math.max(minPercentage, randomPercent * 0.8);

            let chunk = Math.floor(amount * randomPercent);
            // Snap to 100s for cleaner numbers
            chunk = Math.round(chunk / 100) * 100;
            if (chunk > remainingAmount) chunk = remainingAmount;

            splits.push(chunk);
            remainingAmount -= chunk;
        }
        // Last person gets the remainder
        splits.push(remainingAmount);

        setTimeout(async () => {
            setIsSpinning(false);
            setSpinTransition('none');
            const finalResults = members.map((m, i) => ({ id: m.id, name: m.name, avatar: m.avatar, amount: splits[i] }));
            setRandomSplits(finalResults);
            setTimeout(() => setShowParticles(false), 2000);

            // Automatic Save to Billing Status
            try {
                setIsSaving(true);
                await createSettlement(Number(id), {
                    totalAmount: Number(amount),
                    description: `랜덤 N빵 (${new Date().toLocaleDateString()})`,
                    type: 'RANDOM',
                    title: `랜덤 N빵 (${new Date().toLocaleDateString()})`,
                    targetMemberIds: memberIds,
                    memberAmounts: finalResults.map((member) => ({
                        memberId: member.id,
                        amount: member.amount,
                    })),
                    rescueMemberIds: null
                });
                setSaveStatus('success');
                if (isMobile) {
                    setTimeout(() => setMobileActiveView('RESULTS'), 800);
                }
            } catch (err) {
                setSaveStatus('error');
                window.alert(err?.message || '랜덤 정산 요청을 저장하지 못했습니다.');
            } finally {
                setIsSaving(false);
            }
        }, duration + 100); // duration + start delay
    };

    const handleSendRequest = async () => {
        if (isSaving || saveStatus === 'success' || members.length === 0 || amount <= 0) return;
        try {
            setIsSaving(true);
            const results = members.map(m => ({
                id: m.id,
                name: m.name,
                avatar: m.avatar,
                amount: getMemberDisplayAmount(m)
            }));

            await createSettlement(Number(id), {
                totalAmount: Number(amount),
                description: `${splitMode === 'EQUAL' ? '균등' : '구제'} N빵 (${new Date().toLocaleDateString()})`,
                type: splitMode,
                targetMemberIds: memberIds,
                title: `${splitMode === 'EQUAL' ? '균등' : '구제'} N빵 (${new Date().toLocaleDateString()})`,
                memberAmounts:
                    splitMode === 'RANDOM'
                        ? results.map((member) => ({
                            memberId: member.id,
                            amount: member.amount,
                        }))
                        : null,
                rescueMemberIds: splitMode === 'RESCUE' ? exemptMembers : null
            });
            setSaveStatus('success');
            if (isMobile) setMobileActiveView('RESULTS');
        } catch (err) {
            setSaveStatus('error');
            window.alert(err?.message || '정산 요청을 저장하지 못했습니다.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleEqualSplit = () => {
        setIsCalculatingEqual(true);
        setHasCalculatedEqual(false);
        setSaveStatus(null);
        setTimeout(() => {
            setIsCalculatingEqual(false);
            setHasCalculatedEqual(true);
        }, 1500);
    };

    const toggleExemptStatus = (memberId) => {
        setExemptMembers((prev) =>
            prev.includes(memberId) ? prev.filter(id => id !== memberId) : [...prev, memberId]
        );
    };

    // --- Sub-Components ---

    const ModeNavigation = () => (
        <div className="mode-nav-card-list">
            {MODES.map(mode => {
                const isActive = splitMode === mode.id;
                return (
                    <button
                        key={mode.id}
                        className={`mode-card-btn ${isActive ? 'active' : ''}`}
                        onClick={() => setSplitMode(mode.id)}
                    >
                        <div className="mode-icon">
                            {mode.icon}
                        </div>
                        <div className="mode-info">
                            <span className="mode-title">{mode.label}</span>
                            <span className="mode-desc">{mode.desc}</span>
                        </div>
                    </button>
                );
            })}
        </div>
    );

    const renderEqualHub = () => (
        <div className="hub-container equal-hub">
            <div className={`equal-animation-box ${isCalculatingEqual ? 'calculating' : ''}`}>
                <div className="total-amount">₩ {amount.toLocaleString()}</div>
                <div className="split-count">÷ {members.length}명</div>
                {hasCalculatedEqual || isCalculatingEqual ? (
                    <div className="result-amount">
                        {isCalculatingEqual ? (
                            <span className="pulsing">계산 중...</span>
                        ) : (
                            <>
                                <span className="unit">₩</span>
                                <span className="value"> {Math.floor(amount / members.length).toLocaleString()}</span>
                                <span className="suffix"> 씩</span>
                            </>
                        )}
                    </div>
                ) : (
                    <div className="result-placeholder">
                        <span className="placeholder-text">인원수만큼 똑같이 나누기</span>
                    </div>
                )}
            </div>

            {!hasCalculatedEqual || isCalculatingEqual ? (
                <button
                    className={`spin-cta-btn equal-btn ${isCalculatingEqual ? 'spinning' : ''}`}
                    onClick={handleEqualSplit}
                    disabled={isCalculatingEqual || isSaving}
                >
                    {isCalculatingEqual ? (
                        <span className="pulsing">나누는 중...</span>
                    ) : isSaving ? (
                        <div className="btn-save-loading">
                            <Loader2 className="animate-spin" size={20} />
                            <span>저장 중...</span>
                        </div>
                    ) : (
                        <span>공평하게 나누기</span>
                    )}
                </button>
            ) : saveStatus === 'success' ? (
                <div className="save-success-badge">
                    <Check size={18} strokeWidth={4} />
                    <span>정산 요청 완료!</span>
                </div>
            ) : (
                <button
                    className="request-send-btn premium-gradient"
                    onClick={handleSendRequest}
                    disabled={isSaving}
                >
                    {isSaving ? (
                        <>
                            <Loader2 className="animate-spin" size={20} />
                            <span>보내는 중...</span>
                        </>
                    ) : (
                        <>
                            <span>정산 요청 보내기</span>
                            <ChevronRight size={20} strokeWidth={3} />
                        </>
                    )}
                </button>
            )}
        </div>
    );

    const renderRouletteHub = () => (
        <div className="hub-container roulette-hub">
            <div className="roulette-stage">
                <div className="roulette-indicator"></div>
                <div className="roulette-3d-frame">
                    <div
                        className={`roulette-wheel-inner ${isSpinning ? 'is-spinning' : ''}`}
                        style={{
                            transform: `rotate(${rotation}deg)`,
                            transition: spinTransition,
                            willChange: 'transform',
                            position: 'relative',
                            width: '100%',
                            height: '100%'
                        }}
                    >
                        {members.map((m, i) => (
                            <div
                                key={m.id}
                                className="wheel-slice"
                                style={{
                                    '--slice-color': m.color,
                                    transform: `rotate(${(i * 360) / members.length}deg)`
                                }}
                            >
                                <div className="slice-content-wrapper">
                                    <div className="member-avatar-box"><span className="emoji">{m.avatar}</span></div>
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="wheel-glass-reflection"></div>
                    <div className="wheel-axle">
                        <div className="axle-icon">
                            <img src={characterSitting} style={{ width: '100%', borderRadius: '50%' }} alt="" />
                        </div>
                    </div>
                </div>
                <div className="character-decor-left"><img src={charRouletteBlue} alt="" style={{ width: '80%' }} /></div>
                <div className="character-decor-right"><img src={charRoulettePink} alt="" style={{ width: '88%' }} /></div>
            </div>
            <div className="hub-action-center" style={{ marginTop: '24px' }}>
                {!randomSplits.length || isSpinning ? (
                    <button className={`spin-cta-btn ${isSpinning ? 'spinning' : ''}`} onClick={handleSpinRoulette} disabled={isSpinning || isSaving}>
                        {isSpinning ? <span className="pulsing">분배 중...</span> : isSaving ? (
                            <div className="btn-save-loading">
                                <Loader2 className="animate-spin" size={20} />
                                <span>저장 중...</span>
                            </div>
                        ) : (
                            <span>운명의 랜덤 분배하기</span>
                        )}
                    </button>
                ) : saveStatus === 'success' ? (
                    <div className="save-success-badge roulette-badge">
                        <Check size={18} strokeWidth={4} />
                        <span>정산 요청 완료!</span>
                    </div>
                ) : null}
            </div>
        </div>
    );

    const renderUnifiedResults = () => {
        const isRandom = splitMode === 'RANDOM';
        const hasRandomResults = randomSplits.length > 0;

        return (
            <div className="unified-results-container fade-in-up">
                <h4 className="results-main-title">
                    {splitMode === 'RANDOM' ? '이번 판의 운명은? 🎲' : '정산 결과'}
                </h4>

                {saveStatus === 'success' && isMobile && (
                    <div className="results-success-header-badge" style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
                        <div className="save-success-badge">
                            <Check size={18} strokeWidth={4} />
                            <span>정산 요청 완료!</span>
                        </div>
                    </div>
                )}
                <div className={`sophisticated-results-list ${isSpinning ? 'spinning-suspense' : ''}`}>
                    {members.map((m, index) => {
                        const splitAmount = getMemberDisplayAmount(m);
                        const percentage = amount > 0 ? Math.round((splitAmount / amount) * 100) : 0;
                        const isHighWeight = percentage >= 40;
                        const isPlaceholder =
                            (isRandom && !hasRandomResults && !isSpinning) ||
                            (splitMode === 'EQUAL' && !hasCalculatedEqual && !isCalculatingEqual) ||
                            (splitMode === 'RESCUE' && saveStatus !== 'success');

                        return (
                            <div key={m.id} className={`premium-result-card ${isPlaceholder ? 'placeholder' : ''}`} style={{ animationDelay: `${index * 0.1}s` }}>
                                <div className="card-top-row">
                                    <div className="member-profile">
                                        <div className="avatar-frame">
                                            <span className="emoji">{m.avatar}</span>
                                        </div>
                                        <div className="name-box">
                                            <span className="member-name">{m.name}</span>
                                            <span className="member-contribution">
                                                {isPlaceholder ? '분배 대기 중...' : `부담 ${percentage}%`}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="amount-display">
                                        {isPlaceholder ? (
                                            <span className="amount-value placeholder">₩ ?????</span>
                                        ) : splitAmount > 0 ? (
                                            <span className={`amount-value ${isHighWeight ? 'danger' : ''}`}>
                                                ₩{splitAmount.toLocaleString()}
                                            </span>
                                        ) : (
                                            <span className="amount-value exempt">면제 🎉</span>
                                        )}
                                    </div>
                                </div>
                                <div className="card-bottom-row">
                                    <div className="premium-bar-track">
                                        <div
                                            className={`premium-bar-fill ${isHighWeight ? 'danger' : ''} ${isPlaceholder ? 'placeholder' : ''}`}
                                            style={{ width: isPlaceholder ? '5%' : `${Math.max(percentage, 2)}%` }}
                                        >
                                            <div className="glow-effect"></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    };

    const renderRescueHub = () => {
        const payingMembersCount = members.length - exemptMembers.length;
        const amountPerPerson = payingMembersCount > 0 ? Math.floor(amount / payingMembersCount) : 0;

        return (
            <div className="hub-container rescue-hub">
                <div className="rescue-stage">
                    <div className="rescue-header">
                        <h4>구제할 멤버 선택 🛟</h4>
                        <p>정산에서 제외할 멤버를 눌러주세요.</p>
                    </div>

                    <div className="rescue-member-list">
                        {members.map((m) => {
                            const isExempt = exemptMembers.includes(m.id);
                            return (
                                <button
                                    key={m.id}
                                    className={`rescue-member-btn ${isExempt ? 'exempt' : ''}`}
                                    onClick={() => toggleExemptStatus(m.id)}
                                >
                                    <div className="member-avatar-wrapper">
                                        <div className="member-avatar">{m.avatar}</div>
                                    </div>
                                    <div className="member-info">
                                        <span className="member-name">{m.name}</span>
                                        <span className="member-status">
                                            {isExempt ? '면제 (₩ 0)' : `₩ ${amountPerPerson.toLocaleString()}`}
                                        </span>
                                    </div>
                                    <div className="member-action">
                                        {isExempt ? <Check size={20} strokeWidth={3} /> : <div className="empty-circle"></div>}
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    <div className="rescue-summary-box">
                        <div className="summary-row">
                            <span>남은 결제 인원</span>
                            <strong>{payingMembersCount}명</strong>
                        </div>
                        <div className="summary-row total">
                            <span>1인당 부담금</span>
                            <strong className="final-amount">₩ {amountPerPerson.toLocaleString()}</strong>
                        </div>
                    </div>

                    <div className="rescue-action-footer">
                        {saveStatus === 'success' && !isMobile ? (
                            <div className="save-success-badge">
                                <Check size={18} strokeWidth={4} />
                                <span>정산 요청 완료!</span>
                            </div>
                        ) : (
                            <button
                                className={`request-send-btn premium-gradient ${isSaving ? 'disabled' : ''}`}
                                onClick={() => {
                                    if (isMobile) setMobileActiveView('RESULTS');
                                    handleSendRequest();
                                }}
                                disabled={isSaving || payingMembersCount === 0 || saveStatus === 'success'}
                            >
                                {isSaving ? (
                                    <>
                                        <Loader2 className="animate-spin" size={20} />
                                        <span>보내는 중...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>정산 요청 보내기</span>
                                        <ChevronRight size={20} strokeWidth={3} />
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    const renderActiveHub = () => {
        const showMobileResults = isMobile && mobileActiveView === 'RESULTS';

        const renderCurrentHub = () => {
            switch (splitMode) {
                case 'EQUAL': return renderEqualHub();
                case 'RESCUE': return renderRescueHub();
                case 'RANDOM':
                default: return renderRouletteHub();
            }
        };

        return (
            <div className="unified-hub-card glass-panel">
                {!isMobile && renderStatCards()}
                {!isMobile && <div className="hub-divider"></div>}
                <div className="hub-content-area">
                    {showMobileResults ? (
                        <div className="mobile-inline-results">
                            <button className="back-to-hub-btn" onClick={() => {
                                setMobileActiveView('HUB');
                                setSaveStatus(null);
                                setRandomSplits([]);
                                setHasCalculatedEqual(false);
                            }}>
                                <ChevronLeft size={18} />
                                <span>뒤로가기</span>
                            </button>
                            {renderUnifiedResults()}
                        </div>
                    ) : (
                        renderCurrentHub()
                    )}
                </div>
            </div>
        );
    };

    const handleAmountChange = (e) => {
        let val = e.target.value.replace(/[^0-9]/g, ''); // 숫자만 허용
        if (val === '') val = '0';
        setAmount(parseInt(val, 10));
    };

    const renderStatCards = () => (
        <div className="dashboard-stats-grid">
            <div className="stat-main-card glass-panel">
                <div className="stat-label">TOTAL SPENT</div>
                <div
                    className="stat-value editable-amount-wrapper"
                    onClick={() => amountInputRef.current?.focus()}
                >
                    <span className="currency-symbol">₩</span>
                    <input
                        ref={amountInputRef}
                        type="text"
                        inputMode="numeric"
                        className="editable-amount-input"
                        value={amount.toLocaleString()}
                        onChange={handleAmountChange}
                        maxLength="9"
                    />
                    <Edit3 className="edit-icon" size={24} strokeWidth={2.5} />
                </div>
                <div className="avatars-row">
                    {members.map(m => (
                        <div key={m.id} className="mini-avatar"><span>{m.avatar}</span></div>
                    ))}
                </div>
            </div>
        </div>
    );


    // --- Main Layout Wrappers ---


    // --- Main Layout Wrappers ---

    const renderMobileLayout = () => (
        <div className="mobile-view-wrapper">
            {/* 고정된 모바일 전용 헤더 (Group Detail Page와 스타일 통일) */}
            <header className="mobile-header">
                <div className="header-title-area">
                    <span className="header-group-name">
                        한강 나들이 모임 <ChevronDown size={20} color="white" />
                    </span>
                </div>
                <div className="header-actions">
                    <NotificationDropdown iconColor="white" />
                    <GroupContextMenu iconColor="white" groupId={id || 1} groupName="한강 나들이 모임" extraActions={extraActions} />
                </div>
            </header>

            {/* 고정된 상단 요약 섹션 */}
            <section className="mobile-sticky-summary">
                <div className="summary-content-wrap">
                    <div className="summary-label">TOTAL SPENT</div>
                    <div
                        className="summary-amount-editable"
                        onClick={() => amountInputRef.current?.focus()}
                    >
                        <span className="currency">₩</span>
                        <input
                            ref={amountInputRef}
                            type="text"
                            inputMode="numeric"
                            className="amount-input"
                            value={amount.toLocaleString()}
                            onChange={handleAmountChange}
                            maxLength="9"
                        />
                        <Edit3 size={20} color="white" className="edit-icon" />
                    </div>
                    <div className="summary-avatars">
                        {members.map(m => (
                            <div key={m.id} className="mini-avatar"><span>{m.avatar}</span></div>
                        ))}
                    </div>
                </div>
            </section>

            {/* 위로 스크롤되는 카드 섹션 */}
            <div className="mobile-scrolling-sheet">
                <div className="sheet-content">
                    <ModeNavigation />
                    <div className="hub-mount">
                        {renderActiveHub()}
                    </div>
                </div>
            </div>
        </div>
    );

    const renderWebLayout = () => (
        <div className="web-view-wrapper">
            <header className="detail-header web-only-flex">
                <div className="header-actions">
                    <NotificationDropdown />
                    <GroupContextMenu groupId={id || 1} groupName="한강 나들이 모임" extraActions={extraActions} />
                </div>
            </header>

            <header className="timeline-header web-only-header">
                <div className="timeline-header-top">
                    <div className="timeline-header-left">
                        <div className="title-group-container" style={{ position: 'relative' }}>
                            <div className="title-group" onClick={() => setIsGroupModalOpen(!isGroupModalOpen)} style={{ cursor: 'pointer' }}>
                                <h1 className="header-title">
                                    <span className="header-title-text">한강 나들이 모임</span>
                                    {isGroupModalOpen ? <ChevronUp size={20} className="chevron-down-icon" /> : <ChevronDown size={20} className="chevron-down-icon" />}
                                </h1>
                            </div>
                            {renderGroupDropdown()}
                        </div>
                    </div>
                </div>
            </header>

            <div className="web-mode-nav-wrapper">
                <ModeNavigation />
            </div>

            <div className="web-content-grid">
                <div className="grid-left-col">
                    {renderActiveHub()}
                </div>
                <div className="grid-right-col">
                    {renderUnifiedResults()}
                </div>
            </div>
        </div>
    );

    const renderGroupDropdown = () => {
        if (!isGroupModalOpen) return null;

        const mockGroups = [
            { id: 1, name: '한강 나들이 모임' },
            { id: 2, name: '동창회' },
            { id: 3, name: '우리 가족' }
        ];

        return (
            <>
                <div className="dropdown-overlay" onClick={() => setIsGroupModalOpen(false)} />
                <div className="group-dropdown-menu">
                    {mockGroups.map(group => (
                        <div
                            key={group.id}
                            className={`dropdown-item ${group.id === 1 ? 'active' : ''}`}
                            onClick={() => {
                                if (group.id !== 1) navigate(`/groups/${group.id}`);
                                setIsGroupModalOpen(false);
                            }}
                        >
                            {group.name}
                        </div>
                    ))}
                </div>
            </>
        );
    };

    return (
        <div className="split-expense-container ultimate-responsive">
            <div className="bg-decorations">
            </div>

            {isMobile ? renderMobileLayout() : renderWebLayout()}
        </div>
    );
};

export default SplitExpensePage;
