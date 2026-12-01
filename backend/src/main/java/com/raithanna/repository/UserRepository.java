package com.raithanna.repository;

import com.raithanna.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByMobile(String mobile);
    Optional<User> findByEmail(String email);
    Optional<User> findByMobileAndRole(String mobile, String role);
    List<User> findByRole(String role);
    List<User> findByRoleIn(List<String> roles);
    List<User> findByVendorApprovalStatus(String vendorApprovalStatus);
    boolean existsByMobile(String mobile);
    boolean existsByEmail(String email);
}
