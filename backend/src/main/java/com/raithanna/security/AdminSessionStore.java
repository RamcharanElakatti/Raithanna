package com.raithanna.security;

import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

@Component
public class AdminSessionStore {

    private static final Duration SESSION_TTL = Duration.ofHours(8);

    private final SecureRandom secureRandom = new SecureRandom();
    private final ConcurrentMap<String, AdminSession> sessions = new ConcurrentHashMap<>();

    public String createSession(String email) {
        byte[] tokenBytes = new byte[32];
        secureRandom.nextBytes(tokenBytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(tokenBytes);
        sessions.put(token, new AdminSession(email, Instant.now().plus(SESSION_TTL)));
        return token;
    }

    public String getEmail(String token) {
        if (!StringUtils.hasText(token)) return null;

        AdminSession session = sessions.get(token);
        if (session == null) return null;
        if (Instant.now().isAfter(session.expiresAt())) {
            sessions.remove(token, session);
            return null;
        }
        return session.email();
    }

    public void invalidate(String token) {
        if (StringUtils.hasText(token)) {
            sessions.remove(token);
        }
    }

    private record AdminSession(String email, Instant expiresAt) {}
}
