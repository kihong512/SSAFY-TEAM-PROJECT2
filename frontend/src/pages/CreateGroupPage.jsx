import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Bell, Menu } from 'lucide-react';
import Button from '../components/ui/Button';
import './CreateGroupPage.css';

const CreateGroupPage = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        monthlyFee: ''
    });

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        // 모임 생성 제출 동작
        console.log('Create group', formData);
        navigate('/groups/new_id'); // mock redirect
    };

    return (
        <div className="transfer-page-container">
            {/* Desktop Header */}
            <header className="detail-header desktop-only-flex">
                <div className="header-back-btn" onClick={() => navigate(-1)}>
                    <ChevronLeft size={20} />
                    <span>뒤로</span>
                </div>
                <div className="header-actions">
                    <button className="icon-btn-sm"><Bell size={20} /></button>
                    <button className="icon-btn-sm"><Menu size={20} /></button>
                </div>
            </header>

            {/* Mobile Header */}
            <header className="main-sticky-header mobile-only-flex" style={{ padding: '12px 20px' }}>
                <div className="header-back-btn" onClick={() => navigate(-1)} style={{ margin: 0 }}>
                    <ChevronLeft size={24} />
                </div>
                <div className="header-actions">
                    <button className="icon-btn-sm"><Bell size={20} /></button>
                    <button className="icon-btn-sm"><Menu size={20} /></button>
                </div>
            </header>

            <div className="transfer-content">
                <h2 className="content-title">새 모임 만들기</h2>

                <form className="create-group-form" onSubmit={handleSubmit}>
                    <div className="transfer-form-layout">
                        <section className="form-section">
                            <label className="section-label">모임 이름</label>
                            <input
                                className="styled-input w-full"
                                type="text"
                                name="name"
                                placeholder="예: 강남 풋살 모임, 주말 맛집 탐방 등"
                                value={formData.name}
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
                                    name="monthlyFee"
                                    placeholder="0"
                                    step="10000"
                                    value={formData.monthlyFee}
                                    onChange={handleChange}
                                />
                                <span className="currency-unit">원</span>
                            </div>
                            <p className="form-feedback">기본 회비는 월 기준으로 설정되며, 나중에 언제든지 변경할 수 있습니다.</p>
                        </section>
                    </div>

                    <div className="transfer-footer">
                        <button className="main-transfer-btn" type="submit" disabled={!formData.name}>
                            모임 만들기
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateGroupPage;
