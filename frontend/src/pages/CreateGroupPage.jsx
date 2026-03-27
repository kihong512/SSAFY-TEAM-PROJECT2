import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import NotificationDropdown from '../components/ui/NotificationDropdown';
import GroupContextMenu from '../components/ui/GroupContextMenu';
import { createMeeting, getMeetingDetail, updateMeeting } from '../api/meetings';
import './CreateGroupPage.css';

const CreateGroupPage = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const isEditMode = !!id;

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        duesAmount: '',
        duesDay: '',
        lateInterestRate: '',
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoading, setIsLoading] = useState(isEditMode);
    const [errorMessage, setErrorMessage] = useState('');

    useEffect(() => {
        if (isEditMode) {
            const fetchMeeting = async () => {
                setIsLoading(true);
                try {
                    const data = await getMeetingDetail(id);
                    setFormData({
                        title: data.title || '',
                        description: data.description || '',
                        duesAmount: data.duesAmount || '',
                        duesDay: data.duesDay || '',
                        lateInterestRate: data.lateInterestRate || '',
                    });
                } catch {
                    setErrorMessage('모임 정보를 불러오지 못했습니다.');
                } finally {
                    setIsLoading(false);
                }
            };
            fetchMeeting();
        }
    }, [id, isEditMode]);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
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
            };

            if (isEditMode) {
                await updateMeeting(id, payload);
                window.alert('모임 정보가 수정되었습니다.');
                navigate(`/groups/${id}`);
            } else {
                const response = await createMeeting(payload);
                navigate(`/groups/${response.meetingId}`);
            }
        } catch (error) {
            setErrorMessage(error.message || `모임을 ${isEditMode ? '수정' : '생성'}하지 못했습니다.`);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="create-group-container">
            <header className="detail-header">
                <div className="tr-header-back" onClick={() => navigate(-1)}>
                    <ChevronLeft size={20} />
                    <span className="desktop-back-text">뒤로</span>
                    <span className="mobile-header-title">
                        {isEditMode ? '모임 정보 수정' : '모임 생성'}
                    </span>
                </div>
                <div className="header-actions">
                    <NotificationDropdown />
                    <GroupContextMenu
                        groupId={isEditMode ? id : null}
                        groupName={isEditMode ? formData.title || '모임' : ''}
                        disableAutoGroupContext={!isEditMode}
                    />
                </div>
            </header>

            <div className="transfer-content">
                <h2 className="content-title">{isEditMode ? '모임 정보 수정' : '모임 생성'}</h2>
                {isLoading ? (
                    <div style={{ padding: '40px', textAlign: 'center', color: '#666' }}>정보를 불러오는 중...</div>
                ) : (
                    <>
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
                                    disabled={!formData.title.trim() || isSubmitting}
                                >
                                    {isSubmitting ? `${isEditMode ? '수정' : '생성'} 중...` : (isEditMode ? '정보 수정하기' : '모임 만들기')}
                                </button>
                            </div>
                        </form>
                    </>
                )}
            </div>
        </div>
    );
};

export default CreateGroupPage;
