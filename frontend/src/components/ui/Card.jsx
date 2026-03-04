import React from 'react';
import './Card.css';

const Card = ({ children, className = '', padding = 'md', noShadow = false, ...props }) => {
    return (
        <div
            className={`card card-p-${padding} ${noShadow ? 'card-no-shadow' : ''} ${className}`}
            {...props}
        >
            {children}
        </div>
    );
};

export default Card;
