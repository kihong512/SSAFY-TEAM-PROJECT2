package com.backend.domain.auth.service;

import com.backend.domain.auth.dto.MfaChallengeResponse;
import com.backend.domain.auth.dto.MfaCodesResponse;
import com.backend.domain.auth.dto.MfaSetupResponse;
import com.backend.domain.auth.dto.MfaStatusResponse;
import com.backend.domain.user.entity.MfaEnrollmentStatus;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.entity.UserMfa;
import com.backend.domain.user.entity.UserMfaBackupCode;
import com.backend.domain.user.entity.UserMfaTrustedDevice;
import com.backend.domain.user.repository.UserMfaBackupCodeRepository;
import com.backend.domain.user.repository.UserMfaRepository;
import com.backend.domain.user.repository.UserMfaTrustedDeviceRepository;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.auth.AuthProperties;
import com.backend.global.auth.CryptoService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.warrenstrange.googleauth.GoogleAuthenticator;
import com.warrenstrange.googleauth.GoogleAuthenticatorKey;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class MfaService {

    private static final String CHALLENGE_PREFIX = "auth:mfa:challenge:";
    private static final String SETUP_PREFIX = "auth:mfa:setup:";
    private static final String OTP_METHOD = "otp";
    private static final String BACKUP_METHOD = "backup";
    private static final String MFA_ISSUER = "Ttomodachi";
    private static final int BACKUP_CODE_COUNT = 8;
    private static final String BACKUP_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private final UserQueryService userQueryService;
    private final UserMfaRepository userMfaRepository;
    private final UserMfaBackupCodeRepository backupCodeRepository;
    private final UserMfaTrustedDeviceRepository trustedDeviceRepository;
    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;
    private final GoogleAuthenticator googleAuthenticator;
    private final CryptoService cryptoService;
    private final PasswordEncoder passwordEncoder;
    private final AuthProperties authProperties;

    private final SecureRandom secureRandom = new SecureRandom();

    @Transactional(readOnly = true)
    public MfaStatusResponse getStatus(Long userId) {
        UserMfa userMfa = userMfaRepository.findByUserUserId(userId).orElse(null);
        boolean enabled = userMfa != null && userMfa.isEnabled();
        MfaEnrollmentStatus enrollmentStatus = userMfa != null
                ? userMfa.getEnrollmentStatus()
                : MfaEnrollmentStatus.PENDING;

        return new MfaStatusResponse(
                enabled,
                enrollmentStatus,
                backupCodeRepository.findByUserUserIdAndUsedAtIsNull(userId).size(),
                true
        );
    }

    @Transactional(readOnly = true)
    public boolean isMfaEnabled(Long userId) {
        return userMfaRepository.findByUserUserId(userId)
                .map(UserMfa::isEnabled)
                .orElse(false);
    }

    @Transactional(readOnly = true)
    public MfaEnrollmentStatus getEnrollmentStatus(Long userId) {
        return userMfaRepository.findByUserUserId(userId)
                .map(UserMfa::getEnrollmentStatus)
                .orElse(MfaEnrollmentStatus.PENDING);
    }

    @Transactional
    public MfaSetupResponse startSetup(Long userId) {
        User user = userQueryService.getByIdOrThrow(userId);
        UserMfa userMfa = userMfaRepository.findByUserUserId(userId).orElse(null);
        if (userMfa != null && userMfa.isEnabled()) {
            throw new BusinessException(ErrorCode.MFA_ALREADY_ENABLED);
        }

        MfaSetupRecord setupRecord = readSetupRecord(userId).orElseGet(() -> createSetupRecord(userId));
        String secret = cryptoService.decrypt(setupRecord.secretEnc());
        String manualKey = groupSecret(secret);
        String otpauthUrl = "otpauth://totp/" + MFA_ISSUER + ":" + user.getEmail()
                + "?secret=" + secret
                + "&issuer=" + MFA_ISSUER;
        return new MfaSetupResponse(otpauthUrl, manualKey, setupRecord.expiresAt());
    }

    @Transactional
    public MfaCodesResponse enable(Long userId, String otpCode) {
        User user = userQueryService.getByIdOrThrow(userId);
        UserMfa userMfa = getOrCreateUserMfa(user);
        if (userMfa.isEnabled()) {
            throw new BusinessException(ErrorCode.MFA_ALREADY_ENABLED);
        }

        MfaSetupRecord setupRecord = readSetupRecord(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.MFA_SETUP_NOT_FOUND));

        String secret = cryptoService.decrypt(setupRecord.secretEnc());
        verifyOtp(secret, otpCode);

        userMfa.enable(setupRecord.secretEnc());
        deleteSetupRecord(userId);

        return new MfaCodesResponse(replaceBackupCodes(user));
    }

    @Transactional
    public MfaCodesResponse regenerateBackupCodes(Long userId, String otpCode) {
        User user = userQueryService.getByIdOrThrow(userId);
        UserMfa userMfa = getEnabledUserMfa(userId);
        verifyOtp(cryptoService.decrypt(userMfa.getSecretEnc()), otpCode);
        return new MfaCodesResponse(replaceBackupCodes(user));
    }

    @Transactional
    public void disable(Long userId, String otpCode) {
        UserMfa userMfa = getEnabledUserMfa(userId);
        verifyOtp(cryptoService.decrypt(userMfa.getSecretEnc()), otpCode);
        userMfa.disable();
        backupCodeRepository.deleteByUserUserId(userId);
        trustedDeviceRepository.deleteByUserUserId(userId);
        deleteSetupRecord(userId);
    }

    @Transactional
    public void deferEnrollment(Long userId) {
        User user = userQueryService.getByIdOrThrow(userId);
        UserMfa userMfa = getOrCreateUserMfa(user);
        if (userMfa.isEnabled()) {
            throw new BusinessException(ErrorCode.MFA_ALREADY_ENABLED);
        }
        userMfa.markDeferred();
    }

    @Transactional
    public boolean requiresChallenge(User user, String trustedDeviceToken) {
        UserMfa userMfa = userMfaRepository.findByUserUserId(user.getUserId()).orElse(null);
        if (userMfa == null || !userMfa.isEnabled()) {
            return false;
        }
        return !isTrustedDeviceValid(user.getUserId(), trustedDeviceToken);
    }

    public String createChallenge(User user) {
        Instant expiresAt = Instant.now().plusSeconds(authProperties.jwt().mfaChallengeTtlSeconds());
        String challengeId = UUID.randomUUID().toString();
        writeRedisValue(
                challengeKey(challengeId),
                new MfaChallengeRecord(user.getUserId(), user.getProvider(), expiresAt),
                authProperties.jwt().mfaChallengeTtlSeconds()
        );
        return challengeId;
    }

    public MfaChallengeResponse getChallenge(String challengeId) {
        if (!StringUtils.hasText(challengeId)) {
            return new MfaChallengeResponse(false, null, null);
        }

        return readChallengeRecord(challengeId)
                .map(record -> new MfaChallengeResponse(true, record.provider(), record.expiresAt()))
                .orElse(new MfaChallengeResponse(false, null, null));
    }

    @Transactional
    public VerifiedMfaLogin verifyChallenge(String challengeId, String method, String code, boolean rememberDevice) {
        MfaChallengeRecord challengeRecord = readChallengeRecord(challengeId)
                .orElseThrow(() -> new BusinessException(ErrorCode.MFA_CHALLENGE_EXPIRED));

        User user = userQueryService.getByIdOrThrow(challengeRecord.userId());
        UserMfa userMfa = getEnabledUserMfa(user.getUserId());
        String normalizedMethod = method.toLowerCase(Locale.ROOT);

        if (OTP_METHOD.equals(normalizedMethod)) {
            verifyOtp(cryptoService.decrypt(userMfa.getSecretEnc()), code);
        } else if (BACKUP_METHOD.equals(normalizedMethod)) {
            consumeBackupCode(user.getUserId(), code);
        } else {
            throw new BusinessException(ErrorCode.INVALID_INPUT, "Unsupported MFA verification method.");
        }

        deleteChallenge(challengeId);
        String trustedDeviceToken = rememberDevice ? registerTrustedDevice(user) : null;
        return new VerifiedMfaLogin(user, trustedDeviceToken);
    }

    public void deleteChallenge(String challengeId) {
        if (StringUtils.hasText(challengeId)) {
            redisTemplate.delete(challengeKey(challengeId));
        }
    }

    private boolean isTrustedDeviceValid(Long userId, String token) {
        if (!StringUtils.hasText(token)) {
            return false;
        }

        return trustedDeviceRepository.findByUserUserIdAndTokenHash(userId, cryptoService.sha256Hex(token))
                .map(device -> {
                    if (device.isExpired()) {
                        trustedDeviceRepository.delete(device);
                        return false;
                    }
                    device.touch();
                    return true;
                })
                .orElse(false);
    }

    private String registerTrustedDevice(User user) {
        byte[] randomBytes = new byte[32];
        secureRandom.nextBytes(randomBytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);
        trustedDeviceRepository.save(UserMfaTrustedDevice.create(
                user,
                cryptoService.sha256Hex(rawToken),
                LocalDateTime.now().plusSeconds(authProperties.jwt().trustedDeviceTtlSeconds())
        ));
        return rawToken;
    }

    private void verifyOtp(String secret, String otpCode) {
        int numericCode;
        try {
            numericCode = Integer.parseInt(otpCode);
        } catch (NumberFormatException e) {
            throw new BusinessException(ErrorCode.INVALID_OTP_CODE);
        }

        if (!googleAuthenticator.authorize(secret, numericCode)) {
            throw new BusinessException(ErrorCode.INVALID_OTP_CODE);
        }
    }

    private void consumeBackupCode(Long userId, String rawCode) {
        String normalizedCode = rawCode.trim().toUpperCase(Locale.ROOT);
        for (UserMfaBackupCode backupCode : backupCodeRepository.findByUserUserIdAndUsedAtIsNull(userId)) {
            if (passwordEncoder.matches(normalizedCode, backupCode.getCodeHash())) {
                backupCode.markUsed();
                return;
            }
        }
        throw new BusinessException(ErrorCode.INVALID_BACKUP_CODE);
    }

    private UserMfa getEnabledUserMfa(Long userId) {
        UserMfa userMfa = userMfaRepository.findByUserUserId(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.MFA_NOT_ENABLED));
        if (!userMfa.isEnabled()) {
            throw new BusinessException(ErrorCode.MFA_NOT_ENABLED);
        }
        return userMfa;
    }

    private UserMfa getOrCreateUserMfa(User user) {
        return userMfaRepository.findByUserUserId(user.getUserId())
                .orElseGet(() -> userMfaRepository.save(UserMfa.pending(user)));
    }

    private MfaSetupRecord createSetupRecord(Long userId) {
        GoogleAuthenticatorKey key = googleAuthenticator.createCredentials();
        Instant expiresAt = Instant.now().plusSeconds(authProperties.jwt().mfaChallengeTtlSeconds());
        MfaSetupRecord record = new MfaSetupRecord(cryptoService.encrypt(key.getKey()), expiresAt);
        writeRedisValue(setupKey(userId), record, authProperties.jwt().mfaChallengeTtlSeconds());
        return record;
    }

    private Optional<MfaSetupRecord> readSetupRecord(Long userId) {
        return readRedisValue(setupKey(userId), MfaSetupRecord.class);
    }

    private Optional<MfaChallengeRecord> readChallengeRecord(String challengeId) {
        return readRedisValue(challengeKey(challengeId), MfaChallengeRecord.class);
    }

    private <T> Optional<T> readRedisValue(String key, Class<T> type) {
        String rawValue = redisTemplate.opsForValue().get(key);
        if (rawValue == null) {
            return Optional.empty();
        }

        try {
            return Optional.of(objectMapper.readValue(rawValue, type));
        } catch (JsonProcessingException e) {
            redisTemplate.delete(key);
            return Optional.empty();
        }
    }

    private void writeRedisValue(String key, Object value, long ttlSeconds) {
        try {
            redisTemplate.opsForValue().set(key, objectMapper.writeValueAsString(value), Duration.ofSeconds(ttlSeconds));
        } catch (JsonProcessingException e) {
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "Failed to persist MFA state.");
        }
    }

    private void deleteSetupRecord(Long userId) {
        redisTemplate.delete(setupKey(userId));
    }

    private List<String> replaceBackupCodes(User user) {
        backupCodeRepository.deleteByUserUserId(user.getUserId());
        List<String> rawCodes = new ArrayList<>(BACKUP_CODE_COUNT);
        List<UserMfaBackupCode> entities = new ArrayList<>(BACKUP_CODE_COUNT);
        for (int index = 0; index < BACKUP_CODE_COUNT; index++) {
            String rawCode = generateBackupCode();
            rawCodes.add(rawCode);
            entities.add(UserMfaBackupCode.issue(user, passwordEncoder.encode(rawCode)));
        }
        backupCodeRepository.saveAll(entities);
        return rawCodes;
    }

    private String generateBackupCode() {
        return "TTMO-" + randomCodeChunk(4) + "-" + randomCodeChunk(4);
    }

    private String randomCodeChunk(int length) {
        StringBuilder builder = new StringBuilder(length);
        for (int index = 0; index < length; index++) {
            builder.append(BACKUP_CODE_CHARS.charAt(secureRandom.nextInt(BACKUP_CODE_CHARS.length())));
        }
        return builder.toString();
    }

    private String groupSecret(String secret) {
        String sanitized = secret.replace("-", "");
        StringBuilder builder = new StringBuilder();
        for (int index = 0; index < sanitized.length(); index++) {
            if (index > 0 && index % 4 == 0) {
                builder.append('-');
            }
            builder.append(sanitized.charAt(index));
        }
        return builder.toString();
    }

    private String challengeKey(String challengeId) {
        return CHALLENGE_PREFIX + challengeId;
    }

    private String setupKey(Long userId) {
        return SETUP_PREFIX + userId;
    }

    private record MfaChallengeRecord(
            Long userId,
            String provider,
            Instant expiresAt
    ) {
    }

    private record MfaSetupRecord(
            String secretEnc,
            Instant expiresAt
    ) {
    }

    public record VerifiedMfaLogin(
            User user,
            String trustedDeviceToken
    ) {
    }
}
