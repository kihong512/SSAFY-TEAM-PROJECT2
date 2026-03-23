import React, { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { joinMeeting } from '../api/meetings';
import './JoinGroupPage.css';

export default function JoinGroupPage() {
    const { inviteCode } = useParams();
    const navigate = useNavigate();
    const [status, setStatus] = useState('idle'); // 'idle' | 'loading' | 'error'
    const [errorMsg, setErrorMsg] = useState('');

    const handleJoin = async () => {
        setStatus('loading');
        try {
            const data = await joinMeeting(inviteCode);
            navigate(`/groups/${data.meetingId}`, { replace: true });
        } catch (err) {
            if (err?.status === 409) {
                setErrorMsg('이미 참여한 모임입니다.');
            } else {
                setErrorMsg('유효하지 않은 초대 링크입니다.');
            }
            setStatus('error');
        }
    };

    return (
        <div className="join-page">
            <div className="join-card">
                <div className="join-logo">tt</div>
                <h1 className="join-title">또모다치</h1>
                <p className="join-subtitle">모임 초대를 받았습니다</p>
                <div className="join-code-badge">{inviteCode}</div>

                {status === 'error' ? (
                    <>
                        <p className="join-error">{errorMsg}</p>
                        <Link to="/groups" className="join-go-home">내 모임 목록 보기</Link>
                    </>
                ) : (
                    <button
                        className="join-btn"
                        onClick={handleJoin}
                        disabled={status === 'loading'}
                    >
                        {status === 'loading' ? '참여 중...' : '모임 참여하기'}
                    </button>
                )}
            </div>
        </div>
    );
}
