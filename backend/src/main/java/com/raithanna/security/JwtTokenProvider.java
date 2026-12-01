package com.raithanna.security;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Component
public class JwtTokenProvider {

    @Value("${jwt.secret:9a3f8c7e4b2d1a6f8e0d2c4b6a8f1e3d5c7b9a1e3f5d7c9b1a3e5f7d9c1b3a5}")
    private String jwtSecret;

    @Value("${jwt.expiration:86400000}")
    private long jwtExpirationInMs;

    private SecretKey getSigningKey() {
        return Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8));
    }

    public String generateToken(String mobile, String role, Long userId) {
        return generateToken(mobile, role, userId, null, null);
    }

    public String generateToken(String mobile, String role, Long userId, String vendorType, String vendorTypes) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + jwtExpirationInMs);

        JwtBuilder builder = Jwts.builder()
                .subject(mobile)
                .claim("userId", userId)
                .claim("role", role)
                .issuedAt(now)
                .expiration(expiryDate)
                .signWith(getSigningKey());

        if (vendorType != null && !vendorType.isBlank()) {
            builder.claim("vendorType", vendorType);
        }
        if (vendorTypes != null && !vendorTypes.isBlank()) {
            builder.claim("vendorTypes", vendorTypes);
        }

        return builder.compact();
    }

    public Claims getClaimsFromJwt(String token) {
        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public String getMobileFromJwt(String token) {
        return getClaimsFromJwt(token).getSubject();
    }

    public boolean validateToken(String authToken) {
        try {
            Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(authToken);
            return true;
        } catch (JwtException | IllegalArgumentException ex) {
            return false;
        }
    }
}
