package com.raithanna.security;

import com.raithanna.entity.User;
import com.raithanna.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    @Autowired
    private JwtTokenProvider tokenProvider;

    @Autowired
    private AdminSessionStore adminSessionStore;

    @Autowired
    private UserRepository userRepository;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        try {
            boolean adminRequest = request.getRequestURI().startsWith("/api/admin/");
            String adminEmail = adminSessionStore.getEmail(getAdminSessionTokenFromRequest(request));

            if (adminRequest) {
                if (StringUtils.hasText(adminEmail)) {
                    AuthenticatedUser adminPrincipal = new AuthenticatedUser(
                            null, adminEmail, "ADMIN", null, Collections.emptyList(), true
                    );
                    setAuthentication(adminPrincipal, List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));
                }
            } else {
                String jwt = getJwtFromRequest(request);
                if (StringUtils.hasText(jwt) && tokenProvider.validateToken(jwt)) {
                    String mobile = tokenProvider.getMobileFromJwt(jwt);
                    User user = userRepository.findByMobile(mobile).orElse(null);
                    if (user != null
                            && !"Suspended".equalsIgnoreCase(user.getStatus())
                            && !"Banned".equalsIgnoreCase(user.getStatus())) {
                        List<String> vendorTypes = parseVendorTypes(user);
                        AuthenticatedUser principal = new AuthenticatedUser(
                                user.getId(),
                                user.getMobile(),
                                user.getRole(),
                                user.getVendorType(),
                                vendorTypes,
                                false
                        );
                        setAuthentication(principal, buildAuthorities(user, vendorTypes));
                    }
                } else if (StringUtils.hasText(adminEmail)) {
                    AuthenticatedUser adminPrincipal = new AuthenticatedUser(
                            null, adminEmail, "ADMIN", null, Collections.emptyList(), true
                    );
                    setAuthentication(adminPrincipal, List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));
                }
            }
        } catch (Exception ex) {
            logger.error("Could not set user authentication in security context", ex);
        }

        filterChain.doFilter(request, response);
    }

    private void setAuthentication(AuthenticatedUser principal, List<GrantedAuthority> authorities) {
        UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                principal, null, authorities
        );
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }

    private List<String> parseVendorTypes(User user) {
        Set<String> types = new LinkedHashSet<>();
        if (StringUtils.hasText(user.getVendorTypes())) {
            Arrays.stream(user.getVendorTypes().split(","))
                    .map(String::trim)
                    .filter(StringUtils::hasText)
                    .forEach(types::add);
        }
        if (StringUtils.hasText(user.getVendorType())) {
            types.add(user.getVendorType().trim());
        }
        return new ArrayList<>(types);
    }

    private List<GrantedAuthority> buildAuthorities(User user, List<String> vendorTypes) {
        Set<String> roles = new LinkedHashSet<>();
        roles.add("ROLE_USER");

        String rawRole = user.getRole() == null ? "" : user.getRole().trim().toLowerCase();
        switch (rawRole) {
            case "farmer" -> roles.add("ROLE_FARMER");
            case "tenant farmer" -> roles.add("ROLE_TENANT_FARMER");
            case "landowner" -> roles.add("ROLE_LANDOWNER");
            case "agent" -> roles.add("ROLE_AGENT");
            case "vendor" -> {
                roles.add("ROLE_VENDOR");
                for (String type : vendorTypes) {
                    String normalizedType = type.toLowerCase();
                    if (normalizedType.contains("expert")) {
                        roles.add("ROLE_AGRICULTURAL_EXPERT");
                    } else if (normalizedType.contains("testing")) {
                        roles.add("ROLE_SOIL_TESTER");
                    } else if (normalizedType.contains("buyer")) {
                        roles.add("ROLE_BUYER");
                    }
                }
            }
            case "buyer" -> roles.add("ROLE_BUYER");
            case "agricultural expert", "agriculture expert" -> roles.add("ROLE_AGRICULTURAL_EXPERT");
            default -> {
                if (StringUtils.hasText(rawRole)) {
                    roles.add("ROLE_" + rawRole.toUpperCase().replaceAll("[^A-Z0-9]+", "_"));
                }
            }
        }

        return roles.stream()
                .map(SimpleGrantedAuthority::new)
                .collect(java.util.stream.Collectors.toList());
    }

    public String getJwtFromRequest(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        if (request.getCookies() != null) {
            for (Cookie cookie : request.getCookies()) {
                if ("raithanna_auth_token".equals(cookie.getName()) && StringUtils.hasText(cookie.getValue())) {
                    return cookie.getValue();
                }
            }
        }
        return null;
    }

    private String getAdminSessionTokenFromRequest(HttpServletRequest request) {
        if (request.getCookies() == null) return null;
        for (Cookie cookie : request.getCookies()) {
            if ("raithanna_admin_token".equals(cookie.getName()) && StringUtils.hasText(cookie.getValue())) {
                return cookie.getValue();
            }
        }
        return null;
    }
}
