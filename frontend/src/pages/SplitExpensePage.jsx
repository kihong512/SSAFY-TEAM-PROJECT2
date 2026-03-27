import React, { useEffect, useMemo, useRef, useState } from 'react';
import { generateMockMembers } from '../mock/testData';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Scale, Shuffle, LifeBuoy, Check, Edit3, Loader2, Minus, Plus, AlertCircle, Calendar } from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import Avatar from '../components/ui/Avatar';
import Button from '../components/ui/Button';
import { useAuth } from '../auth/useAuth';
import './SplitExpensePage.css';
import { createSettlement } from '../api/fees';
import { getMeetingDetail, getMeetingMembers, getMeetings } from '../api/meetings';

// Assets
import characterSitting from '../assets/character-sitting.png';
import charRouletteBlue from '../assets/char-roulette-blue.png';
import charRoulettePink from '../assets/char-roulette-pink.png';
import charWin from '../assets/char-win.png';
import charLose from '../assets/char-lose.png';

const MEMBER_COLORS = ['#FFD1B3', '#FFDFCC', '#FFEBE0', '#FFF8F5', '#FFC4A3', '#FCD5CE'];
const MEMBER_AVATARS = ['😀', '😎', '🥳', '🤓', '🦁', '🐰', '🐻', '🐱'];

function decorateMembers(rawMembers) {
    return rawMembers.map((member, index) => ({
        id: Number(member.meetingMemberId ?? member.userId),
        userId: Number(member.userId),
        name: member.userName || member.name || `멤버 ${index + 1}`,
        avatar: member.profileImg || member.profileImageUrl || member.profileEmoji || null,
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

    // Navigation guard for deleted groups
    useEffect(() => {
        const deletedIds = JSON.parse(localStorage.getItem('deletedGroupIds') || '[]').map(String);
        if (id && deletedIds.includes(String(id))) {
            navigate('/groups', { replace: true });
        }
    }, [id, navigate]);
    const { user } = useAuth();
    const extraActions = [];
    const amountInputRef = useRef(null);
    const dateInputRef = useRef(null);
    const [meetingName, setMeetingName] = useState('모임');
    const [members, setMembers] = useState([]);
    const [errorMessage, setErrorMessage] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    const handleLoadTestData = () => {
        // Keep all existing real members
        const realMembers = members.filter(m => m.id < 1000);

        // Ensure the current user is in the real list if not already
        const currentUserProfile = realMembers.find(m => m.id === user?.userId);
        let baseList = [...realMembers];

        // Generate enough mock members to reach 30
        const mockRaw = generateMockMembers(Math.max(0, 30 - baseList.length));
        const decoratedMock = decorateMembers(mockRaw);

        const finalMembers = [...baseList, ...decoratedMock];

        setMembers(finalMembers);
        setSelectedMemberIds(finalMembers.map(m => m.id));
        if (amount <= 0) setAmount(300000);
        setErrorMessage('');
    };

    // Core State
    const [splitMode, setSplitMode] = useState('RANDOM'); // 'EQUAL', 'RANDOM', 'RESCUE'
    const [amount, setAmount] = useState(0);
    const [dueDate, setDueDate] = useState(() => {
        const d = new Date();
        d.setDate(d.getDate() + 7);
        return d.toISOString().split('T')[0]; // YYYY-MM-DD
    });
    const [myMeetings, setMyMeetings] = useState([]);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

    const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
    const [isCalendarOpen, setIsCalendarOpen] = useState(false);
    // Random (Roulette) State
    const [isSpinning, setIsSpinning] = useState(false);
    const [rotation, setRotation] = useState(0);
    const [spinTransition, setSpinTransition] = useState('none');
    const [showParticles, setShowParticles] = useState(false);
    const [randomSplits, setRandomSplits] = useState([]);
    const [panelAmounts, setPanelAmounts] = useState([]);
    const [memberPositions, setMemberPositions] = useState([]); // Array of member IDs in their seat order
    const [outcomeType, setOutcomeType] = useState('none'); // 'none', 'congrats', 'frustrate'

    // Rescue State (Manual Selection)
    const [exemptMembers, setExemptMembers] = useState([]);
    const [rescueCount, setRescueCount] = useState(1);

    // Participant Selection State
    const [selectedMemberIds, setSelectedMemberIds] = useState([]);
    const [isConfirmed, setIsConfirmed] = useState(false);



    // Reset equal split result when amount or members change
    useEffect(() => {
        setSaveStatus(null);
        // If selection changes, results should be reset
        if (isConfirmed) setIsConfirmed(false);
    }, [amount, selectedMemberIds.length]);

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
            if (id === 'none') {
                setIsLoading(false);
                return;
            }
            try {
                setIsLoading(true); // Set loading to true before API calls
                const [detailResponse, membersResponse, meetingsResponse] = await Promise.all([
                    getMeetingDetail(id),
                    getMeetingMembers(id),
                    getMeetings(),
                ]);

                if (!isMounted) {
                    return;
                }

                setMyMeetings(Array.isArray(meetingsResponse) ? meetingsResponse : []);

                const decoratedMembers = decorateMembers(
                    Array.isArray(membersResponse) ? membersResponse : [],
                );

                setMeetingName(detailResponse?.title || '모임');
                setMembers(decoratedMembers);
                setSelectedMemberIds(decoratedMembers.map(m => m.id));
                setExemptMembers([]);
                setRandomSplits([]);
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error.message || '정산할 멤버를 불러오지 못했습니다.');
                }
            } finally { // Added finally block
                if (isMounted) {
                    setIsLoading(false); // Set loading to false after API calls
                }
            }
        }

        loadMeetingData();

        return () => {
            isMounted = false;
        };
    }, [id]);



    // Current active members for split
    const activeMembers = useMemo(() =>
        members.filter(m => selectedMemberIds.includes(m.id)),
        [members, selectedMemberIds]);

    // --- Utilities ---

    const generateRandomSplits = (total, count) => {
        if (count <= 0) return [];
        if (count === 1) return [total];

        // Generate n-1 random points
        const points = [];
        for (let i = 0; i < count - 1; i++) {
            points.push(Math.random() * total);
        }
        points.sort((a, b) => a - b);

        let result = [];
        let prev = 0;
        for (let i = 0; i < count - 1; i++) {
            let chunk = Math.floor(points[i] - prev);
            // Snap to 100s for cleaner numbers
            chunk = Math.round(chunk / 100) * 100;
            result.push(chunk);
            prev = points[i];
        }
        result.push(Math.max(0, total - result.reduce((a, b) => a + b, 0)));

        // Final adjustment to ensure it matches total exactly
        const currentTotal = result.reduce((a, b) => a + b, 0);
        const diff = total - currentTotal;
        result[result.length - 1] += diff;

        return result.sort(() => Math.random() - 0.5); // Shuffle panel order
    };

    // Update panel amounts and member seats when amount or selection changes
    useEffect(() => {
        if (activeMembers.length > 0) {
            setPanelAmounts(generateRandomSplits(amount, activeMembers.length));
            setMemberPositions([...activeMembers].sort(() => Math.random() - 0.5).map(m => m.id));
        }
    }, [amount, activeMembers.length]);

    const getMemberDisplayAmount = (m) => {
        if (!selectedMemberIds.includes(m.id)) return 0;

        if (splitMode === 'EQUAL') {
            return activeMembers.length > 0 ? Math.floor(amount / activeMembers.length) : 0;
        }
        if (splitMode === 'RESCUE') {
            const payingCount = activeMembers.length - exemptMembers.length;
            if (exemptMembers.includes(m.id)) return 0;
            return payingCount > 0 ? Math.floor(amount / payingCount) : 0;
        }
        if (splitMode === 'RANDOM') {
            if (randomSplits.length === 0) return 0;
            const splitData = randomSplits.find(rs => rs.id === m.id);
            return splitData ? splitData.amount : 0;
        }
        return 0;
    };

    const MODES = [
        { id: 'EQUAL', label: '균등 분배', desc: '선택 인원 공평하게 나누기', icon: <Scale size={22} /> },
        { id: 'RANDOM', label: '랜덤 분배', desc: '선택 인원 중 운명의 1인?', icon: <Shuffle size={22} /> },
        { id: 'RESCUE', label: '랜덤 구제', desc: '참여자 중 랜덤 면제하기', icon: <LifeBuoy size={22} /> }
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

        setTimeout(async () => {
            setIsSpinning(false);
            setSpinTransition('none');

            // --- REFACTORED RESULT CALCULATION ---
            const n = activeMembers.length;
            const sliceAngle = 360 / n;
            const normalizedRotation = rotation % 360;

            const finalResults = memberPositions.map((mid, i) => {
                const memberAngle = i * sliceAngle;
                let panelIndex = Math.floor(((memberAngle - normalizedRotation) % 360 + 360) % 360 / sliceAngle);

                const member = activeMembers.find(m => m.id === mid);
                return {
                    id: mid,
                    userId: member?.userId,
                    name: member?.name,
                    avatar: member?.avatar,
                    amount: panelAmounts[panelIndex]
                };
            });

            setRandomSplits(finalResults);

            // Determine outcome type for animation (USER Request: Higher than average -> Fireworks)
            const targetUserId = user?.userId;
            const myResult = finalResults.find(rs => rs.userId && targetUserId && String(rs.userId) === String(targetUserId)) ||
                finalResults.find(rs => String(rs.id) === String(targetUserId));

            if (myResult && activeMembers.length > 1) {
                const average = amount / activeMembers.length;
                if (myResult.amount > average + 10) {
                    setOutcomeType('frustrate');
                } else if (myResult.amount < average - 10) {
                    setOutcomeType('congrats');
                }
            }

            setTimeout(() => {
                setShowParticles(false);
                setOutcomeType('none');
            }, 4500);

            // Automatic Save to Billing Status
            try {
                setIsSaving(true);

                const realResults = finalResults.filter(m => m.id < 1000);
                const realSelectedIds = selectedMemberIds.filter(mid => mid < 1000);
                const realTotalAmount = realResults.reduce((sum, m) => sum + m.amount, 0);

                await createSettlement(Number(id), {
                    totalAmount: Number(amount),
                    description: `랜덤 분배 (${new Date().toLocaleDateString()})`,
                    type: 'RANDOM',
                    targetMemberIds: realSelectedIds,
                    title: `랜덤 분배 (${new Date().toLocaleDateString()})`,
                    memberAmounts: realResults.map((member) => ({
                        memberId: member.id,
                        amount: member.amount,
                    })),
                    rescueMemberIds: null,
                    dueDate,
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
        }, duration + 100);
    };

    const handleSendRequest = async (overrideRescueIds = null) => {
        if (isSaving || saveStatus === 'success' || activeMembers.length === 0 || (amount <= 0 && splitMode !== 'RANDOM')) return;
        try {
            setIsSaving(true);
            const realSelectedIds = selectedMemberIds.filter(mid => mid < 1000);

            // Handle case where overrideRescueIds might be a browser event or other non-array
            const effectiveRescues = Array.isArray(overrideRescueIds) ? overrideRescueIds : exemptMembers;
            const realRescues = effectiveRescues.filter(mid => mid < 1000);

            // Calculate individual amounts
            let calculatedMemberAmounts = null;
            let realSettlementTotal = 0;

            if (splitMode === 'EQUAL') {
                const totalCount = activeMembers.length;
                if (totalCount > 0) {
                    const perPerson = Math.floor(Number(amount) / totalCount);

                    // We only send amounts for REAL members to the backend
                    const realParticipants = activeMembers.filter(m => m.id < 1000);
                    calculatedMemberAmounts = realParticipants.map(m => ({
                        memberId: m.id,
                        amount: perPerson
                    }));
                    realSettlementTotal = perPerson * realParticipants.length;
                }
            } else if (splitMode === 'RESCUE') {
                const totalPayingCount = activeMembers.length - (exemptMembers?.length || 0);
                if (totalPayingCount > 0) {
                    const perPerson = Math.floor(Number(amount) / totalPayingCount);

                    const realPayingMembers = activeMembers.filter(m => m.id < 1000 && !exemptMembers.includes(m.id));
                    calculatedMemberAmounts = realPayingMembers.map(m => ({
                        memberId: m.id,
                        amount: perPerson
                    }));
                    realSettlementTotal = perPerson * realPayingMembers.length;
                } else {
                    calculatedMemberAmounts = [];
                    realSettlementTotal = 0;
                }
            }

            await createSettlement(Number(id), {
                totalAmount: Number(amount),
                description: `${splitMode === 'EQUAL' ? '균등 분배' : '랜덤 구제'} (${new Date().toLocaleDateString()})`,
                type: splitMode,
                targetMemberIds: realSelectedIds,
                title: `${splitMode === 'EQUAL' ? '균등 분배' : '랜덤 구제'} (${new Date().toLocaleDateString()})`,
                memberAmounts: calculatedMemberAmounts,
                rescueMemberIds: splitMode === 'RESCUE' ? realRescues : null,
                dueDate,
            });

            setSaveStatus('success');

            // Trigger animation for Equal mode (Everyone pays average -> Congrats)
            setOutcomeType('congrats');
            setTimeout(() => setOutcomeType('none'), 4500);

            if (isMobile) setMobileActiveView('RESULTS');
        } catch (err) {
            setSaveStatus('error');
            window.alert(err?.message || '정산 요청을 저장하지 못했습니다.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleRandomRescue = async () => {
        if (activeMembers.length === 0 || amount <= 0 || isSaving) return;

        // Ensure rescueCount is within bounds
        const count = Math.min(Math.max(1, rescueCount), activeMembers.length - 1);

        // Shuffle active members
        const shuffled = [...activeMembers].sort(() => 0.5 - Math.random());

        // Pick first N
        const chosen = shuffled.slice(0, count).map(m => m.id);
        setExemptMembers(chosen);
        setSaveStatus(null);

        // Determine outcome type for RESCUE
        if (user?.userId) {
            const isExempt = chosen.some(id => String(id) === String(user.userId));
            // Also check if the current user's meetingMemberId is in chosen
            const myMember = activeMembers.find(m => String(m.userId) === String(user.userId));
            const isMemberExempt = myMember && chosen.includes(myMember.id);

            if (isExempt || isMemberExempt) {
                setOutcomeType('congrats'); // Exempt (0 pay) < Average -> Congrats
            } else {
                setOutcomeType('frustrate'); // Paying > Average -> Despair
            }
            setTimeout(() => setOutcomeType('none'), 4500);
        }

        // Immediately send request
        await handleSendRequest(chosen);
    };

    const toggleMemberSelection = (memberId) => {
        setSelectedMemberIds(prev =>
            prev.includes(memberId) ? prev.filter(id => id !== memberId) : [...prev, memberId]
        );
        // Clear previous results when selection changes
        setRandomSplits([]);
        setExemptMembers([]);
        setSaveStatus(null);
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
                        onClick={() => {
                            setSplitMode(mode.id);
                            setIsConfirmed(false);
                            setSaveStatus(null);
                            setRandomSplits([]);
                            setExemptMembers([]);
                            setRotation(0);
                            setIsSpinning(false);
                            if (isMobile) setMobileActiveView('HUB');
                        }}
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

    const renderMemberSelection = () => (
        <div className="hub-container selection-hub">
            <div className="rescue-stage">
                <div className="rescue-header">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h4>참여자 선택하기</h4>
                        <button
                            onClick={handleLoadTestData}
                            style={{
                                fontSize: '0.7rem',
                                background: 'rgba(232, 108, 63, 0.1)',
                                color: '#E86C3F',
                                border: '1px dashed #E86C3F',
                                borderRadius: '4px',
                                padding: '2px 8px',
                                cursor: 'pointer'
                            }}
                        >
                            테스트 데이터(30명)
                        </button>
                    </div>
                    <p>이번 정산에 함께할 멤버를 선택해주세요.</p>
                </div>
                <div className="rescue-member-list">
                    {members.map((m) => {
                        const isSelected = selectedMemberIds.includes(m.id);
                        return (
                            <button
                                key={m.id}
                                className={`rescue-member-btn ${isSelected ? 'selected' : 'unselected'}`}
                                onClick={() => toggleMemberSelection(m.id)}
                            >
                                <div className="member-avatar-wrapper">
                                    <Avatar src={m.avatar?.startsWith('http') ? m.avatar : null} name={m.avatar?.startsWith('http') ? m.name : (m.avatar || m.name)} size="sm" />
                                </div>
                                <div className="member-info">
                                    <span className="member-name">{m.name}</span>
                                    <span className="member-status">
                                        {isSelected ? '참여 중' : '제외됨'}
                                    </span>
                                </div>
                                <div className="member-action">
                                    {isSelected ? <Check size={20} strokeWidth={3} color="#FF6B00" /> : <div className="empty-circle"></div>}
                                </div>
                            </button>
                        );
                    })}
                </div>
                <div className="rescue-action-footer">
                    <button
                        className="request-send-btn premium-gradient"
                        onClick={() => setIsConfirmed(true)}
                        disabled={selectedMemberIds.length === 0}
                    >
                        <span>{selectedMemberIds.length}명 선택 완료</span>
                        <ChevronRight size={20} strokeWidth={3} />
                    </button>
                </div>
            </div>
        </div>
    );

    const renderEqualHub = () => {
        const perPerson = activeMembers.length > 0 ? Math.floor(amount / activeMembers.length) : 0;

        return (
            <div className={`hub-container equal-hub ${outcomeType}`}>
                <OutcomeEffects />
                {isConfirmed && (
                    <button className="back-to-selection-link" onClick={() => setIsConfirmed(false)}>
                        <ChevronLeft size={14} />
                        <span>참여자 다시 선택</span>
                    </button>
                )}
                <div className="equal-animation-box">
                    {!isMobile && <div className="total-amount">₩ {amount.toLocaleString()}</div>}
                    <div className="split-count">÷ {activeMembers.length}명</div>
                    {amount > 0 ? (
                        <div className="result-amount">
                            <span className="unit">₩</span>
                            <span className="value"> {perPerson.toLocaleString()}</span>
                            <span className="suffix"> 씩</span>
                        </div>
                    ) : (
                        <div className="result-placeholder">
                            <span className="placeholder-text">금액을 입력해주세요</span>
                        </div>
                    )}
                </div>

                {saveStatus === 'success' ? (
                    <div className="save-success-badge">
                        <Check size={18} strokeWidth={4} />
                        <span>정산 요청 완료!</span>
                    </div>
                ) : (
                    <button
                        className="request-send-btn premium-gradient"
                        onClick={() => handleSendRequest()}
                        disabled={isSaving || amount <= 0 || activeMembers.length === 0}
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
    };

    const renderRouletteHub = () => {
        const n = activeMembers.length;
        if (n === 0) return null;

        const sliceAngle = 360 / n;
        const isHighDensity = n > 12;
        const isVeryHighDensity = n > 20;

        const gradientParts = Array.from({ length: n }).map((_, i) => {
            const start = i * sliceAngle;
            const end = (i + 1) * sliceAngle;
            const color = i % 2 === 0 ? '#FFD8A8' : '#FFF9F6';
            return `${color} ${start}deg ${end}deg`;
        });

        const hubStyle = {
            background: `conic-gradient(from ${-sliceAngle / 2}deg, ${gradientParts.join(', ')})`,
            transform: `rotate(${rotation}deg)`,
            transition: spinTransition
        };

        return (
            <div className={`hub-container roulette-hub ${outcomeType}`}>
                {isConfirmed && (
                    <button className="back-to-selection-link" onClick={() => setIsConfirmed(false)}>
                        <ChevronLeft size={14} />
                        <span>참여자 다시 선택</span>
                    </button>
                )}

                <div className="roulette-stage">
                    <OutcomeEffects />
                    <div className={`roulette-3d-frame ${saveStatus === 'success' ? 'fade-out' : ''}`}>
                        <div
                            className={`roulette-wheel-inner ${isSpinning ? 'is-spinning' : ''}`}
                            style={hubStyle}
                        >
                            {Array.from({ length: n }).map((_, i) => {
                                const angle = i * sliceAngle;
                                const amt = panelAmounts[i] || 0;
                                return (
                                    <div
                                        key={i}
                                        className="wheel-slice-label-anchor"
                                        style={{ transform: `rotate(${angle}deg)` }}
                                    >
                                        <div className="panel-amount">
                                            {n > 1 && !isVeryHighDensity && amt > 0 && (
                                                <>
                                                    <span className="currency">₩</span>
                                                    <span className="value">{amt.toLocaleString()}</span>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        <div className="wheel-axle">
                            <div className="axle-center">
                                <img src={charRoulettePink} alt="center" style={{ width: '40px', height: '40px', objectFit: 'contain' }} />
                            </div>
                        </div>
                    </div>

                    <div className={`roulette-member-points ${isHighDensity ? 'high-density' : ''} ${isVeryHighDensity ? 'very-high-density' : ''} ${saveStatus === 'success' ? 'fade-out' : ''}`}>
                        {memberPositions.map((mid, i) => {
                            const member = activeMembers.find(m => m.id === mid);
                            if (!member) return null;
                            const angle = i * sliceAngle;

                            return (
                                <div
                                    key={mid}
                                    className="member-pointer-wrapper"
                                    style={{ transform: `rotate(${angle}deg)` }}
                                >
                                    <div className="member-pointer-node" style={{ '--angle': `${angle}deg` }}>
                                        <div className="pointer-avatar">
                                            <Avatar src={member.avatar?.startsWith('http') ? member.avatar : null} name={member.avatar?.startsWith('http') ? member.name : (member.avatar || member.name)} size={isVeryHighDensity ? "xs" : (isHighDensity ? "sm" : "md")} />
                                        </div>
                                        {!isHighDensity && (
                                            <div className="pointer-name">{member.name}</div>
                                        )}
                                        <div className="pointer-arrow">▼</div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className={`my-result-highlight ${saveStatus === 'success' ? 'show' : ''}`}>
                        <span className="highlight-label">나의 정산 금액</span>
                        <div className="highlight-amount">
                            ₩ {(() => {
                                const targetUserId = user?.userId;
                                // Find my result by comparing with userId (if available)
                                const myResult = randomSplits.find(rs => rs.userId && targetUserId && String(rs.userId) === String(targetUserId)) ||
                                    randomSplits.find(rs => String(rs.id) === String(targetUserId)) ||
                                    (randomSplits.length > 0 ? randomSplits[0] : null);
                                return (myResult?.amount || 0).toLocaleString();
                            })()}
                        </div>
                    </div>

                    <div className={`character-decor-left ${saveStatus === 'success' ? 'slide-out' : ''}`}>
                        <img src={charRouletteBlue} alt="decoration" />
                    </div>
                    <div className={`character-decor-right ${saveStatus === 'success' ? 'slide-out' : ''}`}>
                        <img src={charRoulettePink} alt="decoration" />
                    </div>
                </div>

                <div className="hub-action-center">
                    {!randomSplits.length || isSpinning ? (
                        <button
                            className={`spin-cta-btn ${isSpinning ? 'spinning' : ''}`}
                            onClick={handleSpinRoulette}
                            disabled={isSpinning || amount <= 0}
                        >
                            {isSpinning ? '행운의 분배 중...' : '룰렛 돌리기 🎡'}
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
    };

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
                        const isSelected = selectedMemberIds.includes(m.id);
                        const splitAmount = isSelected ? getMemberDisplayAmount(m) : 0;
                        const percentage = (isSelected && amount > 0) ? Math.round((splitAmount / amount) * 100) : 0;
                        const isHighWeight = percentage >= 40;
                        const isPlaceholder =
                            (isRandom && !hasRandomResults && !isSpinning) ||
                            (splitMode === 'EQUAL' && amount <= 0) ||
                            (splitMode === 'RESCUE' && saveStatus !== 'success');


                        return (
                            <div
                                key={m.id}
                                className={`premium-result-card ${!isSelected ? 'unselected-member' : (amount === 0 ? 'placeholder' : '')}`}
                                style={{ animationDelay: `${index * 0.05}s` }}
                            >
                                <div className="card-top-row">
                                    <div className="member-profile">
                                        <div className="avatar-frame">
                                            <Avatar src={m.avatar?.startsWith('http') ? m.avatar : null} name={m.avatar?.startsWith('http') ? m.name : (m.avatar || m.name)} size="md" />
                                        </div>
                                        <div className="name-box">
                                            <span className="member-name">{m.name}</span>
                                            <span className="member-contribution">
                                                {!isSelected ? '이번 정산 제외' : (splitMode === 'RESCUE' && exemptMembers.includes(m.id) ? '면제 🎉' : (isPlaceholder ? '분배 대기 중...' : `부담 ${percentage}%`))}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="amount-display">
                                        {isPlaceholder && isSelected ? (
                                            <span className="amount-value placeholder">₩ ?????</span>
                                        ) : (
                                            <span className={`amount-value ${!isSelected ? 'excluded' : (splitAmount > (amount / activeMembers.length) * 1.5 ? 'danger' : (splitAmount === 0 && isSelected ? 'exempt' : ''))}`}>
                                                {isSelected ? `₩ ${splitAmount.toLocaleString()}` : '₩ 0'}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                {isSelected && (
                                    <div className="premium-bar-track">
                                        <div
                                            className={`premium-bar-fill ${isSelected && splitAmount >= amount * 0.5 ? 'danger' : ''}`}
                                            style={{ width: `${percentage}%` }}
                                        >
                                            <div className="glow-effect"></div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    };

    const renderRescueHub = () => {
        const payingMembersCount = activeMembers.length - exemptMembers.length;
        const amountPerPerson = payingMembersCount > 0 ? Math.floor(amount / payingMembersCount) : 0;

        const previewPayingCount = activeMembers.length - (Number(rescueCount) || 0);
        const previewAmountPerPerson = previewPayingCount > 0 ? Math.floor(amount / previewPayingCount) : amount;

        return (
            <div className={`hub-container rescue-hub ${outcomeType}`}>
                <OutcomeEffects />
                {isConfirmed && (
                    <button className="back-to-selection-link" onClick={() => setIsConfirmed(false)}>
                        <ChevronLeft size={14} />
                        <span>참여자 다시 선택</span>
                    </button>
                )}
                <div className="rescue-stage">
                    <div className="rescue-header">
                        {saveStatus === 'success' ? (
                            <>
                                <h4>구제 결과 확인! 🛟</h4>
                                <p className="rescue-result-summary">
                                    나머지 인원 1인당 <strong>₩ {amountPerPerson.toLocaleString()}</strong> 정산
                                </p>
                            </>
                        ) : (
                            <>
                                <h4>랜덤 구제 🛟</h4>
                                <p>몇 명을 정산에서 면제할까요?</p>
                            </>
                        )}
                    </div>

                    {saveStatus === 'success' ? (
                        <div className="rescue-post-selection">
                            <div className="rescue-member-list result-view">
                                {activeMembers.filter(m => exemptMembers.includes(m.id)).map((m) => {
                                    return (
                                        <div
                                            key={m.id}
                                            className="rescue-member-btn result-item exempt"
                                        >
                                            <div className="member-avatar-wrapper">
                                                <Avatar src={m.avatar?.startsWith('http') ? m.avatar : null} name={m.avatar?.startsWith('http') ? m.name : (m.avatar || m.name)} size="sm" />
                                            </div>
                                            <div className="member-info">
                                                <span className="member-name">{m.name}</span>
                                                <div className="member-status">
                                                    <span className="exempt-badge">🛟 면제 확정!</span>
                                                </div>
                                            </div>
                                            <div className="member-action-minimal">
                                                <Check size={18} strokeWidth={4} color="#E86C3F" />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ) : (
                        <div className="rescue-pre-selection">
                            <div className="rescue-card-unified">
                                <div className="rescue-random-input-box">
                                    <div className="rescue-count-stepper">
                                        <button className="stepper-btn" onClick={() => setRescueCount(prev => Math.max(1, prev - 1))} disabled={activeMembers.length < 2}>
                                            <Minus size={18} />
                                        </button>
                                        <div className="input-group">
                                            <input
                                                type="number"
                                                className="rescue-count-input"
                                                value={rescueCount}
                                                disabled={activeMembers.length < 2}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    if (val === '') {
                                                        setRescueCount('');
                                                    } else {
                                                        const num = parseInt(val, 10);
                                                        setRescueCount(Math.min(activeMembers.length - 1, Math.max(1, num)));
                                                    }
                                                    setSaveStatus(null);
                                                }}
                                                onBlur={() => {
                                                    if (rescueCount === '' || isNaN(rescueCount)) {
                                                        setRescueCount(1);
                                                    }
                                                }}
                                            />
                                            <span className="input-suffix">명</span>
                                        </div>
                                        <button className="stepper-btn" onClick={() => setRescueCount(prev => Math.min(activeMembers.length - 1, prev + 1))} disabled={activeMembers.length < 2}>
                                            <Plus size={18} />
                                        </button>
                                    </div>
                                    <button
                                        className="rescue-random-btn"
                                        onClick={handleRandomRescue}
                                        disabled={isSaving || activeMembers.length < 2}
                                    >
                                        {isSaving ? <Loader2 className="animate-spin" size={18} /> : <Shuffle size={18} />}
                                        {isSaving ? '보내는 중...' : '랜덤 선택'}
                                    </button>
                                </div>

                                <div className="divider-full"></div>

                                <div className="amount-preview-card-section">
                                    {activeMembers.length < 2 ? (
                                        <div className="member-count-warning">
                                            <AlertCircle size={16} />
                                            <span>랜덤 구제는 2명 이상 참여시 가능합니다.</span>
                                        </div>
                                    ) : (
                                        <div className="amount-preview-content">
                                            <span className="label">1인당 예상 정산 금액</span>
                                            <div className="value-row">
                                                <span className="amount">₩ {previewAmountPerPerson.toLocaleString()}</span>
                                                <span className="condition">({rescueCount}명 면제 시)</span>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    const OutcomeEffects = () => {
        if (outcomeType === 'none') return null;

        if (outcomeType === 'congrats') {
            // "Optimized Grand Finale Fanfare" - 7 Sequential Bursts with reduced particle count for performance
            const burstSets = useMemo(() => [
                { id: 'c', count: 40, x: '50%', y: '50%', s: 1.2, d: 0 },
                { id: 'tl', count: 20, x: '20%', y: '25%', s: 0.8, d: 0.2 },
                { id: 'tr', count: 20, x: '80%', y: '25%', s: 0.8, d: 0.4 },
                { id: 'bl', count: 20, x: '25%', y: '75%', s: 0.7, d: 0.6 },
                { id: 'br', count: 20, x: '75%', y: '75%', s: 0.7, d: 0.8 },
                { id: 'mt', count: 20, x: '50%', y: '20%', s: 0.6, d: 1.0 },
                { id: 'mb', count: 20, x: '50%', y: '80%', s: 0.6, d: 1.2 }
            ], []);

            return (
                <div className="outcome-effects-overlay congrats">
                    {/* Floating Lucky Text */}
                    <div className="lucky-text-wrap">
                        <span className="lucky-text">LUCKY!!</span>
                    </div>

                    {/* Constant Sparkles - Reduced count */}
                    <div className="sparkle-stream">
                        {Array.from({ length: 20 }).map((_, i) => (
                            <div
                                key={`s-${i}`}
                                className="tiny-sparkle"
                                style={{
                                    left: `${Math.random() * 100}%`,
                                    top: `${Math.random() * 100}%`,
                                    animationDelay: `${Math.random() * 2}s`
                                }}
                            />
                        ))}
                    </div>

                    {/* Winning Character Bounce */}
                    <div className="winner-character-wrap">
                        <img src={charWin} alt="Winner" className="winner-character-img" />
                    </div>

                    {burstSets.map(burst => (
                        <div
                            key={burst.id}
                            className="burst-group"
                            style={{
                                left: burst.x,
                                top: burst.y,
                                transform: `translate(-50%, -50%) scale(${burst.s})`,
                                animationDelay: `${burst.d}s`
                            }}
                        >
                            {Array.from({ length: burst.count }).map((_, i) => {
                                const angle = Math.random() * 360;
                                const velocity = 50 + Math.random() * 250;
                                const tx = Math.cos(angle * Math.PI / 180) * velocity;
                                const ty = Math.sin(angle * Math.PI / 180) * velocity;
                                const delay = burst.d + (Math.random() * 0.4);
                                const size = 4 + Math.random() * 12;
                                const colors = ['#FFD700', '#FF8E5E', '#FF4E50', '#FACD3D', '#FFFFFF', '#4FACFE', '#00F2FE', '#7952B3', '#FF6B6B', '#51CF66', '#A5D8FF', '#E599F7'];
                                const color = colors[i % colors.length];

                                const rand = Math.random();
                                const type = rand < 0.35 ? 'circle' : (rand < 0.7 ? 'strip' : 'star');

                                return (
                                    <div
                                        key={`${burst.id}-${i}`}
                                        className={`burst-particle ${type}`}
                                        style={{
                                            '--tx': `${tx}px`,
                                            '--ty': `${ty}px`,
                                            '--delay': `${delay}s`,
                                            '--size': `${size}px`,
                                            '--color': color
                                        }}
                                    />
                                );
                            })}
                        </div>
                    ))}
                </div>
            );
        }

        if (outcomeType === 'frustrate') {
            // "Despair Rain (절망)" - Rain, Tears, and Shrinking/Crying Character
            return (
                <div className="outcome-effects-overlay frustrate">
                    {/* Floating Unlucky Text */}
                    <div className="lucky-text-wrap">
                        <span className="unlucky-text">UNLUCKY..</span>
                    </div>

                    {/* Character Crying in Despair */}
                    <div className="frustrated-character-wrap">
                        <img src={charLose} alt="Lose" className="frustrated-character-img" />
                    </div>

                    <div className="rain-container">
                        {Array.from({ length: 120 }).map((_, i) => {
                            const isTear = Math.random() > 0.8;
                            return (
                                <div
                                    key={i}
                                    className={isTear ? 'tear-drop' : 'rain-drop'}
                                    style={{
                                        left: `${Math.random() * 100}%`,
                                        animationDelay: `${Math.random() * 2.5}s`,
                                        animationDuration: `${0.6 + Math.random() * 0.4}s`
                                    }}
                                />
                            );
                        })}
                    </div>
                </div>
            );
        }

        return null;
    };

    const renderActiveHub = () => {
        const showMobileResults = isMobile && mobileActiveView === 'RESULTS';

        const renderCurrentHub = () => {
            if (!isConfirmed) return renderMemberSelection();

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
        let val = e.target.value.replace(/[^0-9]/g, '');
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
                    style={{ padding: '12px 36px 12px 24px', borderRadius: '24px', width: '340px', justifyContent: 'space-between', boxSizing: 'border-box' }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span className="currency-symbol" style={{ fontSize: '2.4rem' }}>₩</span>
                        <input
                            ref={amountInputRef}
                            type="text"
                            inputMode="numeric"
                            className="editable-amount-input"
                            value={amount.toLocaleString()}
                            onChange={handleAmountChange}
                            maxLength="9"
                            style={{ fontSize: '2.4rem', width: '160px' }}
                        />
                    </div>
                    <Edit3
                        className="edit-icon"
                        size={28}
                        strokeWidth={2.5}
                        style={{ width: '28px', height: '28px', minWidth: '28px', minHeight: '28px' }}
                    />
                </div>

                <div className="stat-label" style={{ marginTop: '16px' }}>정산 마감일</div>
                <div
                    className="stat-value editable-amount-wrapper"
                    onClick={() => {
                        if (isCalendarOpen) {
                            dateInputRef.current?.blur();
                            setIsCalendarOpen(false);
                        } else {
                            dateInputRef.current?.showPicker();
                            setIsCalendarOpen(true);
                        }
                    }}
                    style={{
                        padding: '4px 36px 4px 20px',
                        borderRadius: '16px',
                        width: '340px',
                        justifyContent: 'space-between',
                        boxSizing: 'border-box',
                        cursor: 'pointer',
                        position: 'relative'
                    }}
                >
                    <input
                        ref={dateInputRef}
                        type="date"
                        value={dueDate}
                        onChange={(e) => {
                            setDueDate(e.target.value);
                            setIsCalendarOpen(false);
                        }}
                        onBlur={() => {
                            // Delay slightly to allow click handler to see state
                            setTimeout(() => setIsCalendarOpen(false), 200);
                        }}
                        className="custom-date-input-refined-v4"
                        style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#4E342E',
                            fontSize: '1.1rem',
                            outline: 'none',
                            fontWeight: 800,
                            fontFamily: 'inherit',
                            width: '180px',
                            appearance: 'none',
                            cursor: 'pointer'
                        }}
                    />
                    <Calendar className="edit-icon" size={20} strokeWidth={2.5} style={{ width: '20px', height: '20px' }} />
                    <style>{`
                        .custom-date-input-refined-v4::-webkit-calendar-picker-indicator {
                            filter: sepia(100%) hue-rotate(320deg) saturate(1000%) brightness(50%);
                            opacity: 0;
                            position: absolute;
                            left: 0; top: 0; width: 100%; height: 100%;
                            cursor: pointer;
                            pointer-events: none;
                        }
                    `}</style>
                </div>

                <div className="summary-avatars">
                    {activeMembers.slice(0, 5).map(m => (
                        <div key={m.id} className="mini-avatar-wrapper" title={m.name}>
                            <Avatar src={m.avatar?.startsWith('http') ? m.avatar : null} name={m.avatar?.startsWith('http') ? m.name : (m.avatar || m.name)} size="sm" stacked />
                        </div>
                    ))}
                    {activeMembers.length > 5 && (
                        <div className="mini-avatar-more" style={{ color: 'white', background: 'rgba(0,0,0,0.3)', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', marginLeft: '-12px', position: 'relative', border: '2px solid white', zIndex: 10 }}>
                            +{activeMembers.length - 5}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );

    const renderMobileLayout = () => (
        <div className="mobile-view-wrapper">
            <header className="mobile-header">
                <div className="header-title-area" onClick={() => setIsGroupModalOpen(!isGroupModalOpen)} style={{ position: 'relative' }}>
                    <span className="header-group-name">
                        {meetingName} <ChevronDown size={20} color="white" />
                    </span>
                    {renderGroupDropdown()}
                </div>
                <div className="header-actions">
                    <NotificationDropdown iconColor="white" />
                    <GroupContextMenu iconColor="white" groupId={id} groupName={meetingName} extraActions={extraActions} />
                </div>
            </header>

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
                        <Edit3
                            size={28}
                            color="white"
                            className="edit-icon"
                            style={{ width: '28px', height: '28px', minWidth: '28px', minHeight: '28px' }}
                        />
                    </div>
                    <div className="summary-label" style={{ marginTop: '4px' }}>정산 마감일</div>
                    <div
                        className="summary-amount-editable"
                        onClick={() => {
                            if (isCalendarOpen) {
                                dateInputRef.current?.blur();
                                setIsCalendarOpen(false);
                            } else {
                                dateInputRef.current?.showPicker();
                                setIsCalendarOpen(true);
                            }
                        }}
                        style={{
                            marginTop: '4px',
                            padding: '6px 0',
                            marginLeft: '-12px', // Move further left
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'flex-start',
                            gap: '8px',
                            width: 'calc(100% + 12px)',
                            position: 'relative'
                        }}
                    >
                        <input
                            ref={dateInputRef}
                            type="date"
                            value={dueDate}
                            onChange={(e) => {
                                setDueDate(e.target.value);
                                setIsCalendarOpen(false);
                            }}
                            onBlur={() => {
                                setTimeout(() => setIsCalendarOpen(false), 200);
                            }}
                            className="custom-date-input-refined-v3-mobile"
                            style={{
                                background: 'transparent',
                                border: 'none',
                                color: 'white',
                                fontSize: '1.1rem',
                                outline: 'none',
                                fontWeight: 800,
                                flex: 'unset',
                                width: 'auto',
                                cursor: 'pointer',
                                textAlign: 'left'
                            }}
                        />
                        <Calendar size={18} color="white" className="edit-icon" />
                        <style>{`
                            .custom-date-input-refined-v3-mobile::-webkit-calendar-picker-indicator {
                                filter: invert(1);
                                opacity: 0;
                                position: absolute;
                                left: 0; top: 0; width: 100%; height: 100%;
                                cursor: pointer;
                                pointer-events: none;
                            }
                        `}</style>
                    </div>
                    <div className="summary-avatars">
                        {activeMembers.slice(0, 5).map(m => (
                            <div key={m.id} className="mini-avatar-wrapper" title={m.name}>
                                <Avatar src={m.avatar?.startsWith('http') ? m.avatar : null} name={m.avatar?.startsWith('http') ? m.name : (m.avatar || m.name)} size="sm" stacked />
                            </div>
                        ))}
                        {activeMembers.length > 5 && (
                            <div className="mini-avatar-more" style={{ color: 'white', background: 'rgba(255,255,255,0.2)', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', marginLeft: '-15px', position: 'relative', border: '2px solid rgba(255,255,255,0.4)', zIndex: 10 }}>
                                +{activeMembers.length - 5}
                            </div>
                        )}
                    </div>
                </div>
            </section>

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
                    <GroupContextMenu groupId={id} groupName={meetingName} extraActions={extraActions} />
                </div>
            </header>

            <header className="timeline-header web-only-header">
                <div className="timeline-header-top">
                    <div className="timeline-header-left">
                        <div className="title-group-container" style={{ position: 'relative' }}>
                            <div className="title-group" onClick={() => setIsGroupModalOpen(!isGroupModalOpen)} style={{ cursor: 'pointer' }}>
                                <h1 className="header-title">
                                    <span className="header-title-text">{meetingName}</span>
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
        const currentId = Number(id);

        return (
            <>
                <div className="dropdown-overlay" onClick={() => setIsGroupModalOpen(false)} />
                <div className="group-dropdown-menu">
                    {myMeetings.length === 0 ? (
                        <div style={{ padding: '12px 20px', fontSize: '0.875rem', color: '#999', textAlign: 'center' }}>가입된 모임이 없습니다.</div>
                    ) : myMeetings.map(group => (
                        <div
                            key={group.meetingId || group.id}
                            className={`dropdown-item ${(group.meetingId || group.id) === currentId ? 'active' : ''}`}
                            onClick={() => {
                                if ((group.meetingId || group.id) !== currentId) navigate(`/groups/${group.meetingId || group.id}/split`);
                                setIsGroupModalOpen(false);
                            }}
                        >
                            {group.title}
                        </div>
                    ))}
                </div>
            </>
        );
    };

    if (id === 'none') {
        return (
            <div className="split-expense-container ultimate-responsive">
                {isMobile ? (
                    <header className="mobile-header">
                        <div className="header-title-area">
                            <span className="header-group-name">
                                모임 없음
                            </span>
                        </div>
                        <div className="header-actions">
                            <NotificationDropdown iconColor="white" />
                            <GroupContextMenu iconColor="white" groupId={id} groupName={meetingName} extraActions={extraActions} />
                        </div>
                    </header>
                ) : (
                    <header className="detail-header web-only-flex">
                        <div className="header-actions">
                            <NotificationDropdown />
                            <GroupContextMenu groupId={id} groupName={meetingName} extraActions={extraActions} />
                        </div>
                    </header>
                )}
                <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '80px 20px',
                    textAlign: 'center',
                    backgroundColor: 'white',
                    borderRadius: '24px',
                    margin: '32px 16px',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.05)'
                }}>
                    <div style={{
                        fontSize: '3rem',
                        marginBottom: '24px'
                    }}>🔍</div>
                    <h3 style={{
                        fontSize: '1.25rem',
                        fontWeight: '700',
                        color: '#1A1A1A',
                        marginBottom: '12px',
                        lineHeight: '1.4'
                    }}>
                        참여 중인 모임이 없습니다.
                    </h3>
                    <p style={{
                        fontSize: '1rem',
                        color: '#666',
                        marginBottom: '32px',
                        lineHeight: '1.6'
                    }}>
                        먼저 모임에 가입하거나<br />새 모임을 만들어 주세요.
                    </p>
                    <Button
                        variant="primary"
                        onClick={() => navigate('/create')}
                        style={{ padding: '12px 32px' }}
                    >
                        새 모임 만들기
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="split-expense-container ultimate-responsive">
            <div className="bg-decorations">
            </div>

            {isMobile ? renderMobileLayout() : renderWebLayout()}
        </div>
    );
};

export default SplitExpensePage;
