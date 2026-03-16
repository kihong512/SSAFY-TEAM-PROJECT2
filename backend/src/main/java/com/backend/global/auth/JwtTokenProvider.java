package com.backend.global.auth;

import com.auth0.jwt.JWT;
import com.auth0.jwt.JWTVerifier;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.exceptions.JWTVerificationException;
import com.auth0.jwt.exceptions.TokenExpiredException;
import com.auth0.jwt.interfaces.DecodedJWT;
import com.backend.domain.user.entity.User;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Date;

@Component
public class JwtTokenProvider {

    private static final String CLAIM_SESSION_ID = "sid";
    private static final String CLAIM_TOKEN_TYPE = "type";
    private static final String CLAIM_PROVIDER = "provider";
    private static final String TOKEN_TYPE_ACCESS = "access";
    private static final String TOKEN_TYPE_REFRESH = "refresh";

    private final Algorithm algorithm;
    private final JWTVerifier verifier;

    public JwtTokenProvider(AuthProperties authProperties) {
        this.algorithm = Algorithm.HMAC256(authProperties.jwt().secret());
        this.verifier = JWT.require(algorithm).build();
    }

    public String createAccessToken(User user, String sessionId, Instant expiresAt) {
        return JWT.create()
                .withSubject(String.valueOf(user.getUserId()))
                .withClaim(CLAIM_SESSION_ID, sessionId)
                .withClaim(CLAIM_TOKEN_TYPE, TOKEN_TYPE_ACCESS)
                .withClaim(CLAIM_PROVIDER, user.getProvider())
                .withIssuedAt(new Date())
                .withExpiresAt(Date.from(expiresAt))
                .sign(algorithm);
    }

    public String createRefreshToken(User user, String sessionId, String refreshId, Instant expiresAt) {
        return JWT.create()
                .withSubject(String.valueOf(user.getUserId()))
                .withJWTId(refreshId)
                .withClaim(CLAIM_SESSION_ID, sessionId)
                .withClaim(CLAIM_TOKEN_TYPE, TOKEN_TYPE_REFRESH)
                .withClaim(CLAIM_PROVIDER, user.getProvider())
                .withIssuedAt(new Date())
                .withExpiresAt(Date.from(expiresAt))
                .sign(algorithm);
    }

    public TokenClaims parseAccessToken(String token) {
        return parseToken(token, TOKEN_TYPE_ACCESS, ErrorCode.TOKEN_EXPIRED);
    }

    public TokenClaims parseRefreshToken(String token) {
        return parseToken(token, TOKEN_TYPE_REFRESH, ErrorCode.INVALID_REFRESH_TOKEN);
    }

    private TokenClaims parseToken(String token, String expectedType, ErrorCode invalidCode) {
        try {
            DecodedJWT decodedJwt = verifier.verify(token);
            String tokenType = decodedJwt.getClaim(CLAIM_TOKEN_TYPE).asString();

            if (!expectedType.equals(tokenType)) {
                throw new BusinessException(invalidCode);
            }

            return new TokenClaims(
                    Long.parseLong(decodedJwt.getSubject()),
                    decodedJwt.getClaim(CLAIM_PROVIDER).asString(),
                    decodedJwt.getClaim(CLAIM_SESSION_ID).asString(),
                    decodedJwt.getId(),
                    decodedJwt.getExpiresAt().toInstant()
            );
        } catch (TokenExpiredException e) {
            throw new BusinessException(
                    expectedType.equals(TOKEN_TYPE_ACCESS) ? ErrorCode.TOKEN_EXPIRED : ErrorCode.INVALID_REFRESH_TOKEN
            );
        } catch (JWTVerificationException | IllegalArgumentException e) {
            throw new BusinessException(invalidCode);
        }
    }

    public record TokenClaims(
            Long userId,
            String provider,
            String sessionId,
            String tokenId,
            Instant expiresAt
    ) {
    }
}
