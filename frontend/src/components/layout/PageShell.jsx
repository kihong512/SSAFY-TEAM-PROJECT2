import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import NotificationDropdown from '../ui/NotificationDropdown';
import GroupContextMenu from '../ui/GroupContextMenu';
import './PageShell.css';

const PageShell = ({
    title,
    children,
    backTo = null,
    onBack = null,
    actions = null,
    contentClassName = '',
    hideDefaultActions = false,
    hideBack = false,
}) => {
    const navigate = useNavigate();

    const handleBack = () => {
        if (onBack) {
            onBack();
            return;
        }

        if (backTo) {
            navigate(backTo);
            return;
        }

        navigate(-1);
    };

    return (
        <div className="page-shell">
            <header className="page-shell__header">
                {hideBack ? <div /> : (
                    <button className="page-shell__back" onClick={handleBack} type="button">
                        <ChevronLeft size={18} />
                        <span>뒤로</span>
                    </button>
                )}
                <div className="page-shell__actions">
                    {actions ?? (
                        <>
                            {!hideDefaultActions && <NotificationDropdown />}
                            {!hideDefaultActions && <GroupContextMenu />}
                        </>
                    )}
                </div>
            </header>

            <div className={`page-shell__content ${contentClassName}`}>
                <div className="page-shell__title-row">
                    <h1 className="page-shell__title">{title}</h1>
                </div>
                {children}
            </div>
        </div>
    );
};

export default PageShell;
