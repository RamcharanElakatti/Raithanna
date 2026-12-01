package com.raithanna.repository;

import com.raithanna.entity.LeaseApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LeaseApplicationRepository extends JpaRepository<LeaseApplication, String> {
    List<LeaseApplication> findByTenantPhone(String tenantPhone);
    List<LeaseApplication> findByLandListingId(String listingId);
}
