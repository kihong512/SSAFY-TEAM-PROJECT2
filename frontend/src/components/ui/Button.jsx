import React from 'react';
import './Button.css';

const Button = ({
    children,
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    onClick,
    className = '',
    ...props
}) => {
    const classNames = `btn btn-${variant} btn-${size} ${fullWidth ? 'btn-full' : ''} ${className}`;

    return (
        <button className={classNames} onClick={onClick} {...props}>
            {children}
        </button>
    );
};

export default Button;
