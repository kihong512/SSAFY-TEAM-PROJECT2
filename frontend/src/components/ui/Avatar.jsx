import React from 'react';
import './Avatar.css';

const Avatar = ({ src, alt = "프로필", size = 'md', name, stacked = false, className = '' }) => {
    return (
        <div className={`avatar avatar-${size} ${stacked ? 'avatar-stacked' : ''} ${className}`}>
            {src ? (
                <img src={src} alt={alt} className="avatar-img" />
            ) : (
                <div className="avatar-placeholder">
                    {name ? name.substring(0, 1) : '?'}
                </div>
            )}
        </div>
    );
};

export const AvatarGroup = ({ children, max = 5, totalCount }) => {
    const childrenArray = React.Children.toArray(children);
    const showList = childrenArray.slice(0, max);
    const visibleCount = showList.length;
    const remaining = totalCount != null
        ? Math.max(totalCount - visibleCount, 0)
        : Math.max(childrenArray.length - visibleCount, 0);

    return (
        <div className="avatar-group">
            {showList}
            {remaining > 0 && (
                <div className="avatar avatar-sm avatar-stacked avatar-more">
                    +{remaining}
                </div>
            )}
        </div>
    );
};

export default Avatar;
