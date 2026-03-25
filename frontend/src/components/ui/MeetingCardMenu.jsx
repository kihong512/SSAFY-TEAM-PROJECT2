import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MoreVertical, Edit2, Trash2, ChevronRight } from 'lucide-react';
import { deleteMeeting } from '../../api/meetings';
import './MeetingCardMenu.css';

const MeetingCardMenu = ({ meetingId, meetingTitle, onDeleteSuccess }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const menuRef = useRef(null);
    const navigate = useNavigate();

    const toggleMenu = (event) => {
        event.stopPropagation();
        setIsOpen((prev) => !prev);
    };

    const closeMenu = () => setIsOpen(false);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                closeMenu();
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    const handleEdit = (event) => {
        event.stopPropagation();
        navigate(`/groups/${meetingId}/edit`);
        closeMenu();
    };

    const handleDelete = async (event) => {
        event.stopPropagation();
        if (window.confirm(`'${meetingTitle}' 모임을 삭제하시겠습니까?`)) {
            setIsDeleting(true);
            try {
                await deleteMeeting(meetingId);
                
                // If this was the last visited group, clear it to avoid navigation errors
                const lastId = localStorage.getItem('lastVisitedGroupId');
                if (String(lastId) === String(meetingId)) {
                    localStorage.removeItem('lastVisitedGroupId');
                }

                // Track deleted IDs on frontend because backend might still return them in list API
                const deletedIds = JSON.parse(localStorage.getItem('deletedGroupIds') || '[]').map(String);
                const strId = String(meetingId);
                if (!deletedIds.includes(strId)) {
                    deletedIds.push(strId);
                    localStorage.setItem('deletedGroupIds', JSON.stringify(deletedIds));
                }

                window.alert('모임이 삭제되었습니다.');
                if (onDeleteSuccess) onDeleteSuccess();
            } catch (error) {
                window.alert(error.message || '모임을 삭제하지 못했습니다.');
            } finally {
                setIsDeleting(false);
                closeMenu();
            }
        }
    };

    return (
        <div className="meeting-card-menu-container" ref={menuRef}>
            <button
                className={`meeting-menu-trigger ${isOpen ? 'active' : ''}`}
                onClick={toggleMenu}
                aria-label="모임 메뉴"
                type="button"
                disabled={isDeleting}
            >
                <MoreVertical size={18} />
            </button>

            {isOpen && (
                <div className="meeting-menu-dropdown animate-dropdown">
                    <div className="meeting-menu-item" onClick={handleEdit}>
                        <Edit2 size={16} className="menu-icon" />
                        <span className="menu-label">모임 수정</span>
                        <ChevronRight size={14} className="arrow-icon" />
                    </div>
                    <div className="meeting-menu-divider"></div>
                    <div className="meeting-menu-item danger" onClick={handleDelete}>
                        <Trash2 size={16} className="menu-icon" />
                        <span className="menu-label">모임 삭제</span>
                        <ChevronRight size={14} className="arrow-icon" />
                    </div>
                </div>
            )}
        </div>
    );
};

export default MeetingCardMenu;
