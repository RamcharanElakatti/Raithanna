package com.raithanna.service;

import com.raithanna.exception.BadRequestException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.security.MessageDigest;
import java.security.SecureRandom;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

/**
 * Manages OTP issuance, expiration, attempt limits, and verification per mobile number.
 */
@Service
public class OtpService {

    private static final Duration OTP_TTL = Duration.ofMinutes(5);
    private static final int MAX_ATTEMPTS = 5;

    private final ConcurrentMap<String, OtpEntry> otpStore = new ConcurrentHashMap<>();
    private final SecureRandom secureRandom = new SecureRandom();
    private final String fixedOtpCode;

    public OtpService(@Value("${app.otp.fixed-code:123456}") String fixedOtpCode) {
        this.fixedOtpCode = fixedOtpCode == null ? "" : fixedOtpCode.trim();
    }

    /**
     * Generates and stores an active OTP for the provided mobile number.
     */
    public String generateOtp(String mobile) {
        String normalizedMobile = normalizeMobile(mobile);
        String code = fixedOtpCode.matches("^\\d{6}$")
                ? fixedOtpCode
                : String.format("%06d", secureRandom.nextInt(1_000_000));
        otpStore.put(normalizedMobile, new OtpEntry(code, Instant.now().plus(OTP_TTL), 0));
        return code;
    }

    /**
     * Verifies the submitted OTP for the mobile number and consumes it on success.
     */
    public void verifyOtp(String mobile, String submittedOtp) {
        String normalizedMobile = normalizeMobile(mobile);
        if (submittedOtp == null || !submittedOtp.trim().matches("^\\d{6}$")) {
            throw new BadRequestException("Please enter a valid 6-digit OTP.");
        }

        OtpEntry entry = otpStore.get(normalizedMobile);
        if (entry == null) {
            throw new BadRequestException("Please request an OTP before verifying.");
        }

        if (Instant.now().isAfter(entry.expiresAt())) {
            otpStore.remove(normalizedMobile, entry);
            throw new BadRequestException("OTP has expired. Please request a new OTP.");
        }

        if (entry.attempts() >= MAX_ATTEMPTS) {
            otpStore.remove(normalizedMobile, entry);
            throw new BadRequestException("Too many invalid OTP attempts. Please request a new OTP.");
        }

        boolean matches = MessageDigest.isEqual(
                entry.code().getBytes(StandardCharsets.UTF_8),
                submittedOtp.trim().getBytes(StandardCharsets.UTF_8)
        );

        if (!matches) {
            otpStore.put(normalizedMobile, new OtpEntry(entry.code(), entry.expiresAt(), entry.attempts() + 1));
            throw new BadRequestException("Invalid OTP. Please enter a valid OTP.");
        }

        otpStore.remove(normalizedMobile, entry);
    }

    private String normalizeMobile(String mobile) {
        String normalized = mobile == null ? "" : mobile.trim();
        if (!normalized.matches("^[6-9]\\d{9}$")) {
            throw new BadRequestException("Please enter a valid 10-digit mobile number.");
        }
        return normalized;
    }

    private record OtpEntry(String code, Instant expiresAt, int attempts) {}
}
