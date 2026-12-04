package com.raithanna.controller;

import com.raithanna.dto.ApiResponse;
import com.raithanna.security.AdminSessionStore;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/auth")
public class AdminAuthController {

    private static final String ADMIN_COOKIE_NAME = "raithanna_admin_token";
    private static final long ADMIN_SESSION_SECONDS = 8 * 60 * 60;

    private final AdminSessionStore adminSessionStore;
    private final String adminEmail;
    private final String adminPassword;
    private final boolean secureCookie;

    public AdminAuthController(
            AdminSessionStore adminSessionStore,
            @Value("${admin.auth.email:admin@gmail.com}") String adminEmail,
            @Value("${admin.auth.password}") String adminPassword,
            @Value("${admin.auth.cookie-secure:false}") boolean secureCookie
    ) {
        this.adminSessionStore = adminSessionStore;
        this.adminEmail = adminEmail.trim();
        this.adminPassword = adminPassword;
        this.secureCookie = secureCookie;
        if (adminPassword.length() < 8) {
            throw new IllegalStateException("ADMIN_PASSWORD must contain at least 8 characters.");
        }
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<Map<String, String>>> login(
            @RequestBody Map<String, String> credentials
    ) {
        if (!StringUtils.hasText(adminPassword)) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(ApiResponse.error("Admin login is not configured on the server."));
        }

        String email = credentials == null ? "" : credentials.getOrDefault("email", "");
        String password = credentials == null ? "" : credentials.getOrDefault("password", "");
        email = email == null ? "" : email.trim();
        password = password == null ? "" : password;
        if (!adminEmail.equalsIgnoreCase(email) || !passwordMatches(password)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(ApiResponse.error("Invalid admin email or password."));
        }

        String token = adminSessionStore.createSession(adminEmail);
        ResponseCookie cookie = ResponseCookie.from(ADMIN_COOKIE_NAME, token)
                .httpOnly(true)
                .secure(secureCookie)
                .path("/")
                .maxAge(ADMIN_SESSION_SECONDS)
                .sameSite("Lax")
                .build();

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(ApiResponse.success("Admin login successful", Map.of(
                        "email", adminEmail,
                        "role", "ADMIN"
                )));
    }

    @GetMapping("/session")
    public ResponseEntity<ApiResponse<Map<String, String>>> getSession() {
        return ResponseEntity.ok(ApiResponse.success("Admin session active", Map.of(
                "email", adminEmail,
                "role", "ADMIN"
        )));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(
            @CookieValue(name = ADMIN_COOKIE_NAME, required = false) String token
    ) {
        adminSessionStore.invalidate(token);
        ResponseCookie cookie = ResponseCookie.from(ADMIN_COOKIE_NAME, "")
                .httpOnly(true)
                .secure(secureCookie)
                .path("/")
                .maxAge(0)
                .sameSite("Lax")
                .build();

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(ApiResponse.success("Admin logout successful", null));
    }

    private boolean passwordMatches(String submittedPassword) {
        return MessageDigest.isEqual(
                submittedPassword.getBytes(StandardCharsets.UTF_8),
                adminPassword.getBytes(StandardCharsets.UTF_8)
        );
    }
}
