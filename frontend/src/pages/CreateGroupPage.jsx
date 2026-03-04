import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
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
        <div className="create-group-page">
            <header className="page-header">
                <button className="back-btn" onClick={() => navigate(-1)}>
                    <ChevronLeft size={24} />
                </button>
                <h1 className="page-title">새 모임 만들기</h1>
                <div style={{ width: 24 }} /> {/* spacing placeholder */}
            </header>

            <form className="create-group-form" onSubmit={handleSubmit}>
                <div className="form-group">
                    <label>모임 이름</label>
                    <input
                        type="text"
                        name="name"
                        placeholder="예: 강남 풋살 모임, 주말 맛집 탐방 등"
                        value={formData.name}
                        onChange={handleChange}
                        required
                    />
                </div>

                <div className="form-group">
                    <label>모임 설명 (선택)</label>
                    <textarea
                        name="description"
                        placeholder="어떤 모임인지 간단히 설명해주세요."
                        rows="3"
                        value={formData.description}
                        onChange={handleChange}
                    ></textarea>
                </div>

                <div className="form-group border-separator"></div>

                <div className="form-group mt-lg">
                    <label>기본 회비 (선택)</label>
                    <div className="input-with-symbol">
                        <span className="symbol">₩</span>
                        <input
                            type="number"
                            name="monthlyFee"
                            placeholder="0"
                            value={formData.monthlyFee}
                            onChange={handleChange}
                        />
                        <span className="suffix">/인</span>
                    </div>
                    <p className="form-feedback">기본 회비는 나중에 언제든지 설정하고 바꿀 수 있습니다.</p>
                </div>

                <div className="form-actions">
                    <Button fullWidth size="lg" type="submit" disabled={!formData.name}>
                        다음 단계
                    </Button>
                </div>
            </form>
        </div>
    );
};

export default CreateGroupPage;
