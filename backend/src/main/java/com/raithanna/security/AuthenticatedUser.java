package com.raithanna.security;

import java.util.List;

/**
 * Security principal representing an authenticated Raithanna user from MySQL.
 */
public record AuthenticatedUser(
        Long id,
        String mobile,
        String role,
        String vendorType,
        List<String> vendorTypes,
        boolean admin
) {
    public boolean hasRole(String expectedRole) {
        if (role == null || expectedRole == null) return false;
        return role.trim().equalsIgnoreCase(expectedRole.trim());
    }

    public boolean hasVendorType(String expectedType) {
        if (expectedType == null) return false;
        if (vendorType != null && vendorType.trim().equalsIgnoreCase(expectedType.trim())) {
            return true;
        }
        return vendorTypes != null && vendorTypes.stream()
                .anyMatch(t -> t != null && t.trim().equalsIgnoreCase(expectedType.trim()));
    }
}
