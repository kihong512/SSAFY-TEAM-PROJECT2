import React from 'react';
import { ChevronDown, Bell, MessageSquare, Menu, MapPin, Receipt, ArrowRight, Plus } from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Avatar from '../components/ui/Avatar';
import './GroupDetailPage.css';

const GroupDetailPage = () => {
    return (
        <div className="group-detail-page">
            {/* Header */}
            <header className="detail-header">
                <div className="header-title">
                    한강 나들이 모임 <ChevronDown size={20} />
                </div>
                <div className="header-actions">
                    <button className="icon-btn-sm"><Bell size={20} /></button>
                    <button className="icon-btn-sm"><MessageSquare size={20} /></button>
                    <button className="icon-btn-sm"><Menu size={20} /></button>
                </div>
            </header>

            <div className="dashboard-grid">
                {/* Main Balance Card */}
                <section className="dashboard-main-card">
                    <div className="card-top-info">
                        <span className="info-badge">다음 회비 납부 D-12</span>
                    </div>

                    <div className="balance-info">
                        <div className="balance-label">모임 잔액</div>
                        <div className="balance-amount">
                            <span className="currency">₩</span>284,500
                        </div>
                        <div className="monthly-fee">이번 달 회비 ₩50,000/인</div>
                    </div>

                    <div className="card-illustration">
                        {/* 캐릭터 목업 */}
                        <div className="mascot">🐶🦊🌸</div>
                    </div>

                    <div className="card-footer-action">
                        <Button variant="secondary" size="sm">
                            <Plus size={16} /> 회비 독촉
                        </Button>
                        <div className="progress-text">8/10 납부완료</div>
                    </div>
                </section>

                {/* Payment Status */}
                <Card className="dashboard-widget payment-widget">
                    <div className="widget-header">
                        <h3>이번 달 납부 현황</h3>
                        <button className="text-btn">전체 보기 <ArrowRight size={16} /></button>
                    </div>
                    <div className="payment-progress">
                        <div className="progress-bar"><div className="progress-fill" style={{ width: '75%' }}></div></div>
                        <div className="progress-stats">
                            <span className="paid-count"><strong>6/8</strong>명 납부완료</span>
                            <span className="paid-percentage">75%</span>
                        </div>
                    </div>
                    <div className="member-status-list">
                        <div className="member-item">
                            <Avatar size="sm" /><span>김하은</span>
                            <span className="badge badge-success">완료</span>
                        </div>
                        <div className="member-item">
                            <Avatar size="sm" /><span>최민호</span>
                            <span className="badge badge-danger">미납</span>
                        </div>
                        <div className="member-item">
                            <Avatar size="sm" /><span>이서연</span>
                            <span className="badge badge-success">완료</span>
                        </div>
                    </div>
                </Card>

                {/* Action Grid (Expense / Map) */}
                <div className="dashboard-action-row">
                    <Button variant="outline" className="dashboard-action-btn">
                        <Receipt size={20} /> 소비내역
                    </Button>
                    <Button variant="outline" className="dashboard-action-btn">
                        <MapPin size={20} /> 지도 보기
                    </Button>
                </div>

                {/* Expenses List Widget */}
                <Card className="dashboard-widget expense-widget">
                    <div className="widget-header">
                        <h3>소비 내역</h3>
                        <button className="text-btn">더 보기 <ArrowRight size={16} /></button>
                    </div>
                    <div className="expense-list">
                        <div className="expense-item">
                            <div className="expense-icon coffee">☕</div>
                            <div className="expense-details">
                                <div className="expense-name">카페 버블</div>
                                <div className="expense-date">4/20</div>
                            </div>
                            <div className="expense-cost">₩ 24,500</div>
                        </div>
                        <div className="expense-item">
                            <div className="expense-icon food">🍜</div>
                            <div className="expense-details">
                                <div className="expense-name">면의열</div>
                                <div className="expense-date">4/19</div>
                            </div>
                            <div className="expense-cost">₩ 18,200</div>
                        </div>
                    </div>
                    <Button variant="outline" fullWidth size="sm" className="mt-md">
                        <Plus size={16} /> 지출 추가
                    </Button>
                </Card>

                {/* Timeline Widget */}
                <Card className="dashboard-widget timeline-widget">
                    <div className="widget-header">
                        <h3>모임 타임라인</h3>
                        <button className="icon-btn-transparent"><ChevronDown size={20} /></button>
                    </div>
                    <div className="timeline-item">
                        <div className="timeline-img-mock">🏕️</div>
                        <div className="timeline-content">
                            <h4>한강 흑철공원</h4>
                            <p>6/15 • ₩120,000</p>
                        </div>
                        <button className="icon-btn-transparent">•••</button>
                    </div>
                </Card>

                {/* Split Action Widget */}
                <div className="split-action-widget">
                    <div className="split-text">
                        <h3>N빵하기</h3>
                        <p>반달빵 & N명 구제</p>
                    </div>
                    <Button variant="surface" size="md">
                        시작하기 <ArrowRight size={16} />
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default GroupDetailPage;
