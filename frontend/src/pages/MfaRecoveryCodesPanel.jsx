import React from 'react';
import Card from '../components/ui/Card';

const MfaRecoveryCodesPanel = ({
    recoveryCodes,
    title = '백업 코드',
    description = '각 코드는 한 번만 사용할 수 있습니다. 안전한 곳에 따로 저장해 주세요.',
    actions = null,
    className = '',
}) => {
    if (!Array.isArray(recoveryCodes) || recoveryCodes.length === 0) {
        return null;
    }

    return (
        <Card className={`security-section-card ${className}`.trim()} noShadow padding="lg">
            <div className="security-section-heading">
                <div>
                    <h3>{title}</h3>
                    <p>{description}</p>
                </div>
            </div>

            <div className="security-code-grid">
                {recoveryCodes.map((recoveryCode) => (
                    <div key={recoveryCode} className="security-code-card">
                        {recoveryCode}
                    </div>
                ))}
            </div>

            {actions ? <div className="security-card-actions">{actions}</div> : null}
        </Card>
    );
};

export default MfaRecoveryCodesPanel;
