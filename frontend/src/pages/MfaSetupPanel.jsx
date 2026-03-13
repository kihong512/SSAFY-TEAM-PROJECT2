import React from 'react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';

const formatTimeLabel = (value) => {
    if (!value) {
        return '';
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return '';
    }

    return date.toLocaleString('ko-KR');
};

const MfaSetupPanel = ({
    title,
    description,
    setupState = 'idle',
    setupData,
    errorMessage = '',
    activationCode,
    onActivationCodeChange,
    onStartSetup,
    onSubmit,
    isSubmitting = false,
    startButtonLabel = '등록 시작',
    retryButtonLabel = '다시 시도',
    submitButtonLabel = '등록 완료',
    emptyStateMessage = 'QR 코드 생성 버튼을 눌러 OTP 등록을 시작해 주세요.',
    className = '',
}) => {
    const isReady = setupState === 'ready' && Boolean(setupData);
    const isLoading = setupState === 'loading';
    const isError = setupState === 'error';
    const qrImageUrl = setupData
        ? `https://quickchart.io/qr?size=240&text=${encodeURIComponent(setupData.otpauthUrl)}`
        : '';
    const expiresAtLabel = formatTimeLabel(setupData?.expiresAt);
    const helperMessage = isLoading
        ? '등록 정보를 준비하고 있어요. 잠시만 기다려 주세요.'
        : isError
            ? errorMessage || '등록 정보를 불러오지 못했습니다. 다시 시도해 주세요.'
            : emptyStateMessage;

    return (
        <Card className={`security-section-card ${className}`.trim()} noShadow padding="lg">
            <div className="security-section-heading">
                <div>
                    <h3>{title}</h3>
                    <p>{description}</p>
                </div>
                {!isReady ? (
                    <Button onClick={onStartSetup} disabled={isLoading}>
                        {isLoading ? '등록 정보 준비 중...' : isError ? retryButtonLabel : startButtonLabel}
                    </Button>
                ) : null}
            </div>

            {!isReady ? (
                isError ? (
                    <div className="security-feedback error">{helperMessage}</div>
                ) : (
                    <p className="security-muted">{helperMessage}</p>
                )
            ) : (
                <div className="security-setup-layout">
                    <div className="security-qr-wrapper">
                        <img className="security-qr-image" src={qrImageUrl} alt="Google Authenticator QR 코드" />
                    </div>

                    <div className="security-setup-details">
                        <div>
                            <span className="security-label">수동 입력 키</span>
                            <div className="security-manual-key">{setupData.manualKey}</div>
                        </div>

                        {expiresAtLabel ? (
                            <p className="security-muted">
                                이 등록 정보는 <strong>{expiresAtLabel}</strong>까지 유효합니다.
                            </p>
                        ) : null}

                        <form className="security-inline-form" onSubmit={onSubmit}>
                            <label className="security-label" htmlFor="enable-otp-code">
                                6자리 OTP 인증번호
                            </label>
                            <input
                                id="enable-otp-code"
                                className="security-code-input"
                                value={activationCode}
                                onChange={(event) =>
                                    onActivationCodeChange(event.target.value.replace(/\D/g, '').slice(0, 6))
                                }
                                inputMode="numeric"
                                placeholder="123456"
                            />
                            <Button type="submit" disabled={isSubmitting || activationCode.length !== 6}>
                                {isSubmitting ? '등록 중...' : submitButtonLabel}
                            </Button>
                        </form>
                    </div>
                </div>
            )}
        </Card>
    );
};

export default MfaSetupPanel;
